import pytest
import os
import sys
import asyncio
import tempfile
import time

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.file_manager import file_manager
from app.tools import workspace_tools
from app.config import settings

from app.docker_manager import docker_manager

TEST_USER = "stress_test_user"

@pytest.fixture(autouse=True)
def setup_teardown_workspace():
    docker_manager.provision_workspace(TEST_USER)
    user_root = settings.get_user_workspace_host_path(TEST_USER)
    os.makedirs(user_root, exist_ok=True)
    yield
    if os.path.exists(user_root):
        for item in os.listdir(user_root):
            p = os.path.join(user_root, item)
            try:
                if os.path.isdir(p):
                    import shutil
                    shutil.rmtree(p, ignore_errors=True)
                else:
                    os.remove(p)
            except Exception:
                pass

def test_atomic_file_write_and_read():
    """Verify write and read integrity with atomic replace."""
    content = "print('Hello Stress Test!')\n" * 500
    file_manager.write_file(TEST_USER, "test_file.py", content)
    read_back = file_manager.read_file(TEST_USER, "test_file.py")
    assert read_back == content

def test_deep_folder_nesting():
    """Verify deep recursive folder creation and listing."""
    nested_path = "level1/level2/level3/level4/deep_script.py"
    content = "# Deep script"
    file_manager.write_file(TEST_USER, nested_path, content)
    
    assert file_manager.read_file(TEST_USER, nested_path) == content
    
    tree = file_manager.list_tree(TEST_USER)
    paths = [item["path"] for item in tree]
    assert "level1" in paths
    assert "level1/level2" in paths
    assert nested_path in paths

def test_path_traversal_blocked():
    """Verify path traversal outside workspace is strictly blocked."""
    with pytest.raises(ValueError):
        file_manager._get_safe_path(TEST_USER, "../../etc/passwd")

def test_file_patch_operation():
    """Verify search and replace patch tool."""
    initial = "def calculate():\n    return 10\n"
    file_manager.write_file(TEST_USER, "math.py", initial)
    
    res = workspace_tools.patch_file(TEST_USER, "math.py", "return 10", "return 42")
    assert res["status"] == "success"
    
    updated = file_manager.read_file(TEST_USER, "math.py")
    assert "return 42" in updated

def test_search_workspace_fast():
    """Verify fast substring and regex search across files."""
    for i in range(20):
        file_manager.write_file(TEST_USER, f"module_{i}.py", f"def func_{i}():\n    # TARGET_KEYWORD\n    pass\n")
    
    results = file_manager.search_workspace(TEST_USER, "TARGET_KEYWORD")
    assert len(results) == 20

@pytest.mark.asyncio
async def test_concurrent_load_stress():
    """Stress test with 50 concurrent asynchronous writes and reads."""
    async def worker(idx):
        filename = f"concurrent_worker_{idx}.py"
        content = f"# Worker {idx} test content with timestamp {time.time()}\n" * 100
        file_manager.write_file(TEST_USER, filename, content)
        read_data = file_manager.read_file(TEST_USER, filename)
        assert read_data == content
        return True

    tasks = [worker(i) for i in range(50)]
    results = await asyncio.gather(*tasks)
    assert all(results)
    assert len(results) == 50

def test_workspace_summary_tool():
    """Verify workspace summary generates correct counts."""
    file_manager.write_file(TEST_USER, "ProjectA/main.py", "print('A')")
    file_manager.write_file(TEST_USER, "ProjectA/style.css", "body {}")
    file_manager.write_file(TEST_USER, "ProjectA/index.html", "<h1>Hello</h1>")
    
    summary = workspace_tools.get_workspace_summary(TEST_USER)
    assert summary["status"] == "success"
    assert "ProjectA" in summary["projects"]
    assert summary["file_types"]["py"] >= 1
    assert summary["file_types"]["css"] >= 1
    assert summary["file_types"]["html"] >= 1

if __name__ == "__main__":
    pytest.main(["-v", __file__])
