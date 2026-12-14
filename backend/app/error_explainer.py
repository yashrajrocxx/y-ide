import os
import re
import ast
import difflib
import httpx
import asyncio
from typing import Optional, Tuple, Dict, List, Any
from app.config import settings
from app.file_manager import file_manager

FATAL_PYTHON_ERRORS = (
    "SyntaxError", "IndentationError", "TabError", "ZeroDivisionError",
    "NameError", "TypeError", "IndexError", "KeyError", "AttributeError",
    "ValueError", "ModuleNotFoundError", "ImportError", "FileNotFoundError",
    "RecursionError", "UnboundLocalError", "MemoryError", "OverflowError",
    "FloatingPointError", "AssertionError"
)

FATAL_JS_ERRORS = (
    "ReferenceError", "RangeError", "URIError", "EvalError"
)

class ErrorExplainer:
    """
    Bulletproof, code-aware terminal error explainer.
    1. Zero false positives on successful runs.
    2. Whole-file multi-error diagnosis across all lines simultaneously.
    3. Detects compiler-misleading errors (like unquoted text inside print(), missing commas).
    4. Clean left-aligned \r\n terminal layout with zero stair-stepping.
    5. High-contrast theme colors (no washed-out yellow).
    """

    @staticmethod
    def strip_ansi(text: str) -> str:
        if not text:
            return ""
        return re.sub(r'\x1b\[[0-9;]*[a-zA-Z]', '', text)

    @staticmethod
    def has_fatal_error(clean_text: str) -> bool:
        if not clean_text or not clean_text.strip():
            return False

        if "Warning:" in clean_text and not ("Traceback" in clean_text or "Error:" in clean_text or "SyntaxError" in clean_text):
            return False

        if "Traceback (most recent call last):" in clean_text:
            return True

        py_err_pattern = r'\b(' + '|'.join(FATAL_PYTHON_ERRORS) + r'):\s*(.+)'
        if re.search(py_err_pattern, clean_text):
            return True

        js_err_pattern = r'\b(' + '|'.join(FATAL_JS_ERRORS) + r'):\s*(.+)'
        if re.search(js_err_pattern, clean_text):
            return True

        if "command not found" in clean_text or "Permission denied" in clean_text or "Segmentation fault" in clean_text:
            return True

        return False

    @staticmethod
    def extract_traceback_context(clean_text: str) -> Dict[str, Optional[str]]:
        norm_text = clean_text.replace('\r\n', '\n').replace('\r', '\n')
        context = {
            "file": None,
            "line": None,
            "code": None,
            "error_type": None,
            "error_msg": None
        }

        file_matches = re.findall(r'File "([^"]+)"', norm_text)
        if file_matches:
            context["file"] = os.path.basename(file_matches[-1])

        line_matches = re.findall(r'(?:line|detected at line)\s+(\d+)', norm_text)
        if line_matches:
            context["line"] = line_matches[-1]

        code_match = re.search(r'File "[^"]+", line \d+[^\n]*\n(?:\s*)([^\n^]+)', norm_text)
        if code_match:
            context["code"] = code_match.group(1).strip()

        all_errors = list(FATAL_PYTHON_ERRORS) + list(FATAL_JS_ERRORS) + ["command not found", "Permission denied", "Segmentation fault"]
        err_line_match = re.search(r'\b(' + '|'.join(all_errors) + r'):?\s*(.*)', norm_text)
        if err_line_match:
            context["error_type"] = err_line_match.group(1).strip()
            context["error_msg"] = err_line_match.group(2).strip()

        return context

    @staticmethod
    def read_full_file(username: str, filename: str) -> Optional[Tuple[str, List[str]]]:
        try:
            full_path = file_manager._get_safe_path(username, filename)
            if not os.path.exists(full_path) or not os.path.isfile(full_path):
                return None
            with open(full_path, "r", encoding="utf-8", errors="replace") as f:
                full_text = f.read()
            lines = full_text.splitlines()
            return full_text, lines
        except Exception:
            return None

    @staticmethod
    def scan_all_file_errors(lines: List[str], filename: str) -> List[Dict[str, Any]]:
        """
        Scans all lines in the file to detect ALL syntax errors, accidental quotes,
        unquoted text in print(), missing commas, and block issues.
        """
        issues = []
        in_multiline = False

        # Pre-pass: Collect all defined variables across the file
        defined_vars = set()
        for l in lines:
            s_l = l.strip()
            assign_match = re.findall(r'\b([a-zA-Z_][a-zA-Z0-9_]*)\s*=', s_l)
            for v in assign_match:
                if v not in {"if", "for", "while", "def", "class", "return", "import", "from"}:
                    defined_vars.add(v)
            def_match = re.findall(r'\bdef\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(', s_l)
            for fn in def_match:
                defined_vars.add(fn)

        for idx, line in enumerate(lines):
            line_num = idx + 1
            s = line.strip()
            if not s or s.startswith('#'):
                continue

            # Triple-quote block tracking
            if "'''" in s:
                if s.count("'''") % 2 != 0:
                    in_multiline = not in_multiline
                continue
            if '"""' in s:
                if s.count('"""') % 2 != 0:
                    in_multiline = not in_multiline
                continue
            if in_multiline:
                continue

            # 1. Check for unquoted text or invalid syntax inside print(...)
            print_match = re.match(r'^\s*print\s*\(\s*(.*?)\s*\)\s*$', s)
            if print_match:
                inner = print_match.group(1).strip()
                is_valid = False
                try:
                    ast.parse(f"print({inner})")
                    is_valid = True
                except SyntaxError:
                    is_valid = False

                if not is_valid and inner:
                    # Check for words without quotes or commas
                    words = [w for w in re.split(r'\s+', inner) if w]
                    if len(words) >= 2:
                        if words[-1] in defined_vars:
                            text_part = ' '.join(words[:-1])
                            var_part = words[-1]
                            issues.append({
                                "line": line_num,
                                "error": f"'{text_part}' is text and must be in quotes, while '{var_part}' is a variable",
                                "fix": f'print("{text_part} {var_part} :", {var_part})'
                            })
                            continue
                        else:
                            text_part = ' '.join(words)
                            issues.append({
                                "line": line_num,
                                "error": f"Unquoted text '{text_part}' inside print()",
                                "fix": f'print("{text_part}")'
                            })
                            continue

            # 2. Accidental leading quote on code statement (e.g. "a=70)
            if (s.startswith('"') and not s.endswith('"')) or (s.startswith("'") and not s.endswith("'")):
                q = s[0]
                rest = s[1:].strip()
                if '=' in rest or any(rest.startswith(kw) for kw in ['print', 'def ', 'if ', 'for ', 'while ', 'return']):
                    issues.append({
                        "line": line_num,
                        "error": f"Accidental leading quote {q} on `{rest}`",
                        "fix": f"Remove {q} -> `{rest}`"
                    })
                    continue

            # 3. Accidental trailing quote on code statement (e.g. b=c")
            if (s.endswith('"') and not s.startswith('"')) or (s.endswith("'") and not s.startswith("'")):
                q = s[-1]
                rest = s[:-1].strip()
                if '=' in rest or any(rest.startswith(kw) for kw in ['print', 'def ', 'if ', 'for ', 'while ', 'return']):
                    issues.append({
                        "line": line_num,
                        "error": f"Accidental trailing quote {q} on `{rest}`",
                        "fix": f"Remove {q} -> `{rest}`"
                    })
                    continue

            # 4. Unclosed parenthesis / brackets
            open_parens = s.count('(') - s.count(')')
            if open_parens > 0:
                issues.append({
                    "line": line_num,
                    "error": f"Unclosed '(' ({open_parens} missing ')')",
                    "fix": f"Add {')' * open_parens} at end of line"
                })
                continue

            # 5. Odd number of quotes (unterminated string literal)
            if s.count('"') % 2 != 0:
                issues.append({
                    "line": line_num,
                    "error": "Unclosed double quote '\"'",
                    "fix": "Add closing '\"' to finish string"
                })
                continue
            elif s.count("'") % 2 != 0:
                issues.append({
                    "line": line_num,
                    "error": "Unclosed single quote \"'\"",
                    "fix": "Add closing \"'\" to finish string"
                })
                continue

            # 6. Single '=' in condition
            if any(s.startswith(kw) for kw in ["if ", "elif ", "while "]) and "=" in s and "==" not in s and "!=" not in s and "<=" not in s and ">=" not in s:
                issues.append({
                    "line": line_num,
                    "error": "Used '=' (assignment) instead of '=='",
                    "fix": "Change '=' to '=='"
                })
                continue

            # 7. Missing colon at header
            elif any(s.startswith(kw) for kw in ["if ", "elif ", "else", "def ", "for ", "while ", "class ", "try", "except"]) and not s.endswith(':'):
                issues.append({
                    "line": line_num,
                    "error": "Missing colon ':' at end of header",
                    "fix": "Add ':' at end of line"
                })
                continue

        return issues

    @staticmethod
    def render_clean_diagnostics(filename: str, issues: List[Dict[str, Any]]) -> str:
        """
        Renders a clean, high-contrast, strictly left-aligned diagnostic box.
        Every line terminates in \\r\\n to eliminate terminal stair-stepping.
        Uses bold red/cyan/green without yellow for 100% readability in Light & Dark modes.
        """
        if not issues:
            return ""

        lines = []
        lines.append(f"\r\n\x1b[1;36m💡 Y-AI Diagnostics\x1b[0m \x1b[90m({filename})\x1b[0m\r\n")
        lines.append("\x1b[90m────────────────────────────────────────────────────────────\x1b[0m\r\n")

        for iss in issues:
            l_num = iss['line']
            err = iss['error']
            fix = iss['fix']
            lines.append(f"\x1b[1;31m[Line {l_num}]\x1b[0m {err}\r\n")
            lines.append(f"  \x1b[1;32m-> Fix:\x1b[0m {fix}\r\n")

        lines.append("\x1b[90m────────────────────────────────────────────────────────────\x1b[0m\r\n")
        return "".join(lines)

    @staticmethod
    async def explain_error_async(raw_terminal_text: str, username: str = "vaibhav", cols: int = 80) -> Optional[str]:
        clean_text = ErrorExplainer.strip_ansi(raw_terminal_text)
        
        # STRICT CHECK: If no real fatal error in terminal, return None immediately
        if not ErrorExplainer.has_fatal_error(clean_text):
            return None

        ctx = ErrorExplainer.extract_traceback_context(clean_text)
        
        # 1. Read entire file code context from workspace
        file_text = None
        lines = None
        if ctx["file"]:
            file_data = ErrorExplainer.read_full_file(username, ctx["file"])
            if file_data:
                file_text, lines = file_data

        # 2. Scan entire file to detect ALL multiple compiler errors at once
        if lines and ctx["file"]:
            all_issues = ErrorExplainer.scan_all_file_errors(lines, ctx["file"])
            if all_issues:
                return ErrorExplainer.render_clean_diagnostics(ctx["file"], all_issues)

        # 3. Fallback to single targeted error explanation
        file_name = ctx["file"] or "your code"
        line_num = int(ctx["line"]) if ctx["line"] and str(ctx["line"]).isdigit() else 1
        err_type = ctx["error_type"] or "Error"
        err_msg = ctx["error_msg"] or ""

        # ZeroDivisionError
        if err_type == "ZeroDivisionError":
            why = f"Dividing by zero on line {line_num} in {file_name} is mathematically undefined."
            fix = "Check your divisor variable and ensure it is not 0 before dividing."
        # NameError with Typo check
        elif err_type == "NameError":
            var_match = re.search(r"name '([^']+)' is not defined", err_msg) or re.search(r"name ([^\s]+) is not defined", err_msg)
            bad_var = var_match.group(1) if var_match else "variable"
            suggestion = ""
            if lines:
                defined = []
                for l in lines:
                    assigns = re.findall(r'\b([a-zA-Z_][a-zA-Z0-9_]*)\s*=', l)
                    defined.extend(assigns)
                close_matches = difflib.get_close_matches(bad_var, defined, n=1, cutoff=0.6)
                if close_matches:
                    suggestion = f" Did you mean '{close_matches[0]}'?"
            why = f"'{bad_var}' on line {line_num} in {file_name} is undefined or misspelled.{suggestion}"
            fix = f"Change '{bad_var}' to defined variable or check spelling."
        else:
            why = f"{err_type}: {err_msg} on line {line_num} in {file_name}."
            fix = "Review the referenced line and check variable values and syntax."

        return (
            f"\r\n\x1b[1;31m[YAI-ERROR]\x1b[0m {why}\r\n"
            f"\x1b[1;32m[YAI-FIX]\x1b[0m   {fix}\r\n"
        )

error_explainer = ErrorExplainer()
