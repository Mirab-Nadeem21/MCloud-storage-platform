// =====================================
// MCLOUD - CLOUD STORAGE PLATFORM
// =====================================

// Maximum storage allowed: 100 GB
const MAX_STORAGE = 100 * 1024 * 1024 * 1024;

// Connect to IndexedDB
let database;

const request = indexedDB.open("CloudNestDB", 1);

request.onupgradeneeded = function(event) {
    database = event.target.result;

    database.createObjectStore("files", {
        keyPath: "id",
        autoIncrement: true
    });
};

request.onsuccess = function(event) {
    database = event.target.result;
    loadFiles();
};

request.onerror = function() {
    alert("Unable to open browser storage.");
};

// Get all files from database
function getFiles(callback) {
    const transaction = database.transaction("files", "readonly");
    const store = transaction.objectStore("files");

    const request = store.getAll();

    request.onsuccess = function() {
        callback(request.result);
    };
}

// Save file in database
function saveFile(file) {
    const transaction = database.transaction("files", "readwrite");
    const store = transaction.objectStore("files");

    store.add({
        name: file.name,
        size: file.size,
        type: file.type,
        data: file,
        date: new Date().toLocaleDateString()
    });

    transaction.oncomplete = function() {
        loadFiles();
    };

    transaction.onerror = function() {
        alert("File could not be saved.");
    };
}

// Upload files
document.getElementById("fileInput").addEventListener("change", function(event) {

    const selectedFiles = Array.from(event.target.files);

    if (selectedFiles.length === 0) return;

    getFiles(function(files) {

        let usedStorage = files.reduce(function(total, file) {
            return total + file.size;
        }, 0);

        let addedStorage = selectedFiles.reduce(function(total, file) {
            return total + file.size;
        }, 0);

        if (usedStorage + addedStorage > MAX_STORAGE) {
            alert("Storage limit (100 GB) reached! Please select smaller files.");
            return;
        }

        selectedFiles.forEach(function(file) {
            saveFile(file);
        });

        alert("Files uploaded successfully!");

    });

    event.target.value = "";
});

// Convert file size into readable format (Bytes, KB, MB, GB)
function formatSize(bytes) {

    if (bytes < 1024) {
        return bytes + " Bytes";
    }

    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(2) + " KB";
    }

    if (bytes < 1024 * 1024 * 1024) {
        return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }

    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

// Choose file icon
function getIcon(name) {

    const extension = name.split(".").pop().toLowerCase();

    if (["jpg", "jpeg", "png", "gif", "webp"].includes(extension)) {
        return "🖼️";
    }

    if (extension === "pdf") {
        return "📕";
    }

    if (["doc", "docx"].includes(extension)) {
        return "📘";
    }

    if (["mp4", "mov"].includes(extension)) {
        return "🎬";
    }

    if (["zip", "rar"].includes(extension)) {
        return "📦";
    }

    return "📄";
}

// Display files
function displayFiles(files, container) {

    container.replaceChildren();

    if (files.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "☁ No files found. Upload your first file!";
        container.appendChild(empty);
        return;
    }

    files.forEach(function(file) {

        const item = document.createElement("div");
        item.className = "file-item";

        const info = document.createElement("div");
        info.className = "file-info";

        const icon = document.createElement("span");
        icon.className = "file-icon";
        icon.textContent = getIcon(file.name);

        const details = document.createElement("div");

        const name = document.createElement("h4");
        name.textContent = file.name;

        const size = document.createElement("p");
        size.textContent = formatSize(file.size) + " • " + file.date;

        details.append(name, size);
        info.append(icon, details);

        const actions = document.createElement("div");
        actions.className = "file-actions";

        // Download button
        const downloadButton = document.createElement("button");
        downloadButton.className = "action-btn";
        downloadButton.textContent = "Download";

        downloadButton.addEventListener("click", function() {
            downloadFile(file);
        });

        // Delete button
        const deleteButton = document.createElement("button");
        deleteButton.className = "action-btn delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function() {
            deleteFile(file.id);
        });

        actions.append(downloadButton, deleteButton);
        item.append(info, actions);

        container.appendChild(item);
    });
}

// Download a file
function downloadFile(file) {

    const url = URL.createObjectURL(file.data);

    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(function() {
        URL.revokeObjectURL(url);
    }, 1000);
}

// Delete a file
function deleteFile(id) {

    const confirmDelete = confirm("Do you want to delete this file?");

    if (!confirmDelete) return;

    const transaction = database.transaction("files", "readwrite");
    const store = transaction.objectStore("files");

    store.delete(id);

    transaction.oncomplete = function() {
        loadFiles();
    };
}

// Load and update dashboard
function loadFiles() {

    getFiles(function(files) {

        // Sort newest first
        files.sort(function(a, b) {
            return b.id - a.id;
        });

        const used = files.reduce(function(total, file) {
            return total + file.size;
        }, 0);

        const remaining = Math.max(0, MAX_STORAGE - used);

        // Update statistics
        document.getElementById("storageUsed").textContent =
            formatSize(used);

        document.getElementById("totalFiles").textContent =
            files.length;

        document.getElementById("storageFree").textContent =
            formatSize(remaining);

        // Update storage progress
        const percentage = Math.min(100, (used / MAX_STORAGE) * 100);

        document.getElementById("sideProgress").style.width =
            percentage + "%";

        document.getElementById("sideStorage").textContent =
            formatSize(used) + " of 100 GB used";

        // Display recent files
        displayFiles(
            files.slice(0, 5),
            document.getElementById("recentFiles")
        );

        // Display all files
        displayFiles(
            files,
            document.getElementById("allFiles")
        );

    });
}

// Search files
document.getElementById("searchInput").addEventListener("input", function() {

    const searchText = this.value.toLowerCase();

    getFiles(function(files) {

        const filteredFiles = files.filter(function(file) {
            return file.name.toLowerCase().includes(searchText);
        });

        displayFiles(
            filteredFiles,
            document.getElementById("allFiles")
        );

    });
});

// Change website pages
function showPage(pageName) {

    const pages = document.querySelectorAll(".page");

    pages.forEach(function(page) {
        page.classList.add("hidden");
    });

    document.getElementById(pageName).classList.remove("hidden");

    const titles = {
        dashboard: "Dashboard",
        files: "My Files",
        resources: "Resources"
    };

    document.getElementById("pageTitle").textContent =
        titles[pageName];

    // Update active sidebar link
    document.querySelectorAll(".nav").forEach(function(link) {

        link.classList.remove("active");

        if (link.dataset.page === pageName) {
            link.classList.add("active");
        }

    });
}

// Sidebar navigation
document.querySelectorAll(".nav").forEach(function(link) {

    link.addEventListener("click", function(event) {
        event.preventDefault();
        showPage(this.dataset.page);
    });

});
