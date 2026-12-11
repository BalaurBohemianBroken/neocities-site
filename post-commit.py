# To add files to an existing commit you need to get hacky. Based on: https://stackoverflow.com/a/12802592

# In pre-commit:
# touch .automated_commit

# In post-commit:
#if [ -e .automated_commit ]
#    then
#    rm .automated_commit
#    python3 post-commit.py
#    git commit --amend -C HEAD --no-verify
#fi

import subprocess
import sys
import re
from pathlib import Path
from datetime import datetime

class SubRepo:
    versions_location = Path("Resources/PageData/Version")
    re_version = r"(\d+)\.(\d+)"
    re_html_version = r'(<b-version src=.+?>)(.+?)(</b-version>)'
    
    def __init__(self, write_to, master_file, *patterns):
        self.write_to = SubRepo.versions_location / Path(write_to)
        self.master_file = master_file  # .html file that has version number within it. 
        self.patterns = patterns  # Regex for any other files that should trigger an update.
    
    def check_match(self, path_to_check):
        if path_to_check == self.master_file:
            return True
        for pattern in self.patterns:
            if re.match(pattern, path_to_check):
                return True
        return False
    
    def update_version(self, msg):
        current_version = 0
        file_content = ""
        if self.write_to.is_file():
            with open(self.write_to, "r") as f:
                line = f.readline()
                current_version = re.match(SubRepo.re_version, line).group(1)
                current_version = int(current_version)
                f.seek(0)
                file_content = f.read()
        current_version += 1
        date = datetime.utcnow().strftime('%Y%m%d')
        version = f"{current_version}.{date}"
        prepend = f"{version} {msg}"
        file_content = f"{prepend}\n{file_content}"
        with open(self.write_to, "w") as f:
            f.write(file_content)
        print(f"Prepended line to {self.write_to}: {prepend}")
        subprocess.check_output(["git", "add", self.write_to])
        
        if self.master_file is not None:
            self.update_html_version(version)
    
    def update_html_version(self, new_version):
        content = ""
        with open(self.master_file, "r") as f:
            content = f.read()
        version_line = re.search(SubRepo.re_html_version, content)
        if version_line is None:
            print(f"Cannot update version in {self.master_file}: Unable to find version element")
            return
        new_version_line = f"{version_line.group(1)}{new_version}{version_line.group(3)}"
        # Lazy to redo the search, but fast to type :)
        content = content.replace(version_line.group(0), new_version_line, 1)
        with open(self.master_file, "w") as f:
            f.write(content)
        print(f"Updated {self.master_file} version from {version_line.group(2)} -> {new_version}")
        subprocess.check_output(["git", "add", self.master_file])
            
            
def get_commit_message():
    return subprocess.check_output(["git", "log", "-1", "--pretty=%B"]).decode().strip()


def get_commit_files():
    output = subprocess.check_output(["git", "diff-tree", "--no-commit-id", "--name-only", "HEAD", "-r"])
    staged_files = { path.decode() for path in output.split(b"\n") if path }
    return staged_files


trackers = [
    SubRepo("console.txt", "console.html", r"Resources\/Console\/.+", r"Resources\/GenericScripts\/b-version.js"),
    SubRepo("terminus.txt", "terminus.html", r"Resources\/Terminus\/.+", r"Resources\/GenericScripts\/b-version.js"),
    SubRepo("MEMORIES OF HIM.txt", "MEMORIES OF HIM.html", r"Resources\/MEMORIES OF HIM\/.+", r"Resources\/GenericScripts\/b-version.js"),
    SubRepo("core functionality.txt", None, r"Resources\/GenericScripts\/.+", r"Resources\/GenericStyles\/.+", r"post-commit\.py", r"Resources\/(all\.js|common\.css|default\.css)"),
]

to_check = get_commit_files()
trackers_to_run = set()
for f in to_check:
    for tracker in trackers:
        if tracker.check_match(f):
            trackers_to_run.add(tracker)

# Prepend to version file
version_message = get_commit_message()
for tracker in trackers_to_run:
    tracker.update_version(version_message)