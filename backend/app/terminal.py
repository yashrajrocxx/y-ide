import os
import sys
import json
import socket
import struct
import asyncio
import subprocess
from typing import Optional
from fastapi import WebSocket, WebSocketDisconnect
from app.docker_manager import docker_manager
from app.ws_manager import ws_manager
from app.config import settings
from app.error_explainer import error_explainer

# Conditionally import platform-specific PTY modules
if settings.IS_WINDOWS:
    try:
        from winpty import PtyProcess
    except ImportError:
        PtyProcess = None
else:
    try:
        import pty
        import fcntl
        import termios
        import select
    except ImportError:
        pass

class TerminalSession:
    def __init__(self, username: str):
        self.username = username
        self.winpty_proc = None
        self.master_fd: Optional[int] = None
        self.proc: Optional[subprocess.Popen] = None
        self.running = False
        self.cols = 80
        self.rows = 24
        self.output_buffer = ""
        self.last_explained_error: Optional[str] = None
        self.is_windows = settings.IS_WINDOWS

    async def start(self, websocket: WebSocket):
        await ws_manager.connect(websocket, self.username, is_terminal=True)
        self.running = True

        if self.is_windows:
            await self._start_winpty_terminal(websocket)
        else:
            await self._start_native_host_pty(websocket)

    async def _start_winpty_terminal(self, websocket: WebSocket):
        """
        Spawns a true interactive ConPTY session inside Arch Linux WSL2 as the dedicated user.
        Full support for ANSI colors, cursor positioning, interactive input(), and signals.
        """
        distro = settings.WSL_DISTRO or "archlinux"
        wsl_workdir = settings.get_user_wsl_path(self.username)

        cmd = [
            "wsl.exe",
            "-d", distro,
            "-u", self.username,
            "--cd", wsl_workdir,
            "-e", "bash"
        ]

        try:
            if PtyProcess is None:
                raise RuntimeError("pywinpty is required on Windows for ConPTY terminal support.")

            self.winpty_proc = PtyProcess.spawn(
                cmd,
                dimensions=(self.rows, self.cols)
            )

            await websocket.send_text(f"\r\n\x1b[1;32m✔ Connected to Arch Linux WSL2 Shell (/home/{self.username}/Y-IDE)\x1b[0m\r\n\r\n")

            read_task = asyncio.create_task(self._read_winpty_loop(websocket))
            write_task = asyncio.create_task(self._write_winpty_loop(websocket))
            await asyncio.gather(read_task, write_task)

        except Exception as e:
            print(f"[Terminal] WSL ConPTY error: {e}")
            await websocket.send_text(f"\r\n\x1b[1;31m✘ Failed to spawn Arch WSL2 terminal: {e}\x1b[0m\r\n")
        finally:
            self.running = False
            self.close()
            ws_manager.disconnect(websocket, self.username, is_terminal=True)

    async def _read_winpty_loop(self, websocket: WebSocket):
        loop = asyncio.get_running_loop()
        while self.running and self.winpty_proc and self.winpty_proc.isalive():
            try:
                data = await loop.run_in_executor(None, self.winpty_proc.read, 4096)
                if not data:
                    await asyncio.sleep(0.01)
                    continue
                await websocket.send_text(data)

                self.output_buffer += data
                if len(self.output_buffer) > 8000:
                    self.output_buffer = self.output_buffer[-4000:]

                if "\n" in data or "\r" in data:
                    explanation = await error_explainer.explain_error_async(self.output_buffer, self.username, self.cols)
                    if explanation and explanation != self.last_explained_error:
                        self.last_explained_error = explanation
                        self.output_buffer = ""
                        await asyncio.sleep(0.04)
                        await websocket.send_text(explanation)
            except EOFError:
                break
            except Exception:
                break

    async def _write_winpty_loop(self, websocket: WebSocket):
        while self.running and self.winpty_proc and self.winpty_proc.isalive():
            try:
                msg = await websocket.receive_text()
                if not msg:
                    break
                if msg.startswith("{") and msg.endswith("}"):
                    try:
                        data_obj = json.loads(msg)
                        if isinstance(data_obj, dict):
                            if data_obj.get("type") == "input" and "data" in data_obj:
                                msg = data_obj["data"]
                            elif data_obj.get("type") == "resize":
                                self.cols = int(data_obj.get("cols", 80))
                                self.rows = int(data_obj.get("rows", 24))
                                try:
                                    self.winpty_proc.setwinsize(self.rows, self.cols)
                                except Exception:
                                    pass
                                continue
                    except Exception:
                        pass

                if "\r" in msg or "\n" in msg:
                    self.last_explained_error = None
                    self.output_buffer = ""

                self.winpty_proc.write(msg)
            except WebSocketDisconnect:
                break
            except Exception:
                break

    async def _start_native_host_pty(self, websocket: WebSocket):
        """
        Spawns a true interactive Linux PTY shell directly in the user's workspace directory.
        """
        import pty
        import fcntl
        import termios
        import select

        user_folder = settings.get_user_workspace_host_path(self.username)
        os.makedirs(user_folder, exist_ok=True)

        try:
            master_fd, slave_fd = pty.openpty()
            self.master_fd = master_fd

            env = os.environ.copy()
            env["TERM"] = "xterm-256color"
            env["COLORTERM"] = "truecolor"
            env["WORKSPACE"] = user_folder

            self.proc = subprocess.Popen(
                ["/bin/bash", "-i"],
                stdin=slave_fd,
                stdout=slave_fd,
                stderr=slave_fd,
                cwd=user_folder,
                preexec_fn=getattr(os, "setsid", None),
                close_fds=True,
                env=env
            )
            os.close(slave_fd)

            flags = fcntl.fcntl(master_fd, fcntl.F_GETFL)
            fcntl.fcntl(master_fd, fcntl.F_SETFL, flags | os.O_NONBLOCK)

            await websocket.send_text(f"\r\n\x1b[1;32m✔ Connected to Linux Workspace Shell ({user_folder})\x1b[0m\r\n\r\n")

            read_task = asyncio.create_task(self._read_host_pty_loop(websocket))
            write_task = asyncio.create_task(self._write_host_pty_loop(websocket))
            await asyncio.gather(read_task, write_task)

        except Exception as e:
            print(f"[Terminal] Native PTY error: {e}")
            await websocket.send_text(f"\r\n\x1b[1;31m✘ Failed to spawn host PTY: {e}\x1b[0m\r\n")
        finally:
            self.running = False
            self.close()
            ws_manager.disconnect(websocket, self.username, is_terminal=True)

    async def _read_host_pty_loop(self, websocket: WebSocket):
        import select
        while self.running and self.master_fd is not None:
            try:
                r, _, _ = select.select([self.master_fd], [], [], 0.02)
                if self.master_fd in r:
                    data = os.read(self.master_fd, 4096)
                    if not data:
                        break
                    text_chunk = data.decode("utf-8", errors="replace")
                    await websocket.send_text(text_chunk)

                    self.output_buffer += text_chunk
                    if len(self.output_buffer) > 8000:
                        self.output_buffer = self.output_buffer[-4000:]

                    if "\n" in text_chunk or "\r" in text_chunk:
                        explanation = await error_explainer.explain_error_async(self.output_buffer, self.username, self.cols)
                        if explanation and explanation != self.last_explained_error:
                            self.last_explained_error = explanation
                            self.output_buffer = ""
                            await asyncio.sleep(0.04)
                            await websocket.send_text(explanation)
                else:
                    await asyncio.sleep(0.01)
            except (BlockingIOError, InterruptedError):
                await asyncio.sleep(0.01)
            except Exception:
                break

    async def _write_host_pty_loop(self, websocket: WebSocket):
        import termios
        import fcntl
        while self.running and self.master_fd is not None:
            try:
                msg = await websocket.receive_text()
                if not msg:
                    break
                if msg.startswith("{") and msg.endswith("}"):
                    try:
                        data_obj = json.loads(msg)
                        if isinstance(data_obj, dict):
                            if data_obj.get("type") == "input" and "data" in data_obj:
                                msg = data_obj["data"]
                            elif data_obj.get("type") == "resize":
                                self.cols = int(data_obj.get("cols", 80))
                                rows = int(data_obj.get("rows", 24))
                                try:
                                    winsize = struct.pack("HHHH", rows, self.cols, 0, 0)
                                    fcntl.ioctl(self.master_fd, termios.TIOCSWINSZ, winsize)
                                except Exception:
                                    pass
                                continue
                    except Exception:
                        pass

                if "\r" in msg or "\n" in msg:
                    self.last_explained_error = None
                    self.output_buffer = ""

                os.write(self.master_fd, msg.encode("utf-8"))
            except WebSocketDisconnect:
                break
            except Exception:
                break

    def close(self):
        if self.winpty_proc:
            try:
                if self.winpty_proc.isalive():
                    self.winpty_proc.terminate()
            except Exception:
                pass
            self.winpty_proc = None

        if self.master_fd is not None:
            try:
                os.close(self.master_fd)
            except Exception:
                pass
            self.master_fd = None

        if self.proc:
            try:
                self.proc.terminate()
            except Exception:
                pass
            self.proc = None
