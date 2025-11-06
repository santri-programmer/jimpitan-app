// IndexedDB utility for offline data storage
class JimpitanDB {
  constructor() {
    this.dbName = "JimpitanAppDB";
    this.version = 1;
    this.db = null;
  }

  // Initialize database
  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => {
        reject(new Error("Failed to open database"));
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Create object store for daily inputs
        if (!db.objectStoreNames.contains("dailyInputs")) {
          const store = db.createObjectStore("dailyInputs", {
            keyPath: "id",
            autoIncrement: true,
          });

          // Create indexes for querying
          store.createIndex("kategori", "kategori", { unique: false });
          store.createIndex("tanggal", "tanggal", { unique: false });
          store.createIndex("donatur", "donatur", { unique: false });
        }

        // Create object store for app settings
        if (!db.objectStoreNames.contains("settings")) {
          const settingsStore = db.createObjectStore("settings", {
            keyPath: "key",
          });
        }
      };
    });
  }

  // Save daily input data
  async saveDailyInput(inputData) {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(["dailyInputs"], "readwrite");
      const store = transaction.objectStore("dailyInputs");

      // Add timestamp
      const dataWithMeta = {
        ...inputData,
        createdAt: new Date().toISOString(),
      };

      const request = store.add(dataWithMeta);

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(new Error("Failed to save data"));
      };
    });
  }

  // Get daily inputs by kategori and date
  async getDailyInputs(kategori, tanggal = null) {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(["dailyInputs"], "readonly");
      const store = transaction.objectStore("dailyInputs");
      const index = store.index("kategori");

      const request = index.getAll(kategori);

      request.onsuccess = () => {
        let results = request.result;

        // Filter by date if provided
        if (tanggal) {
          results = results.filter((item) => item.tanggal === tanggal);
        }

        resolve(results);
      };

      request.onerror = () => {
        reject(new Error("Failed to retrieve data"));
      };
    });
  }

  // Get all daily inputs
  async getAllDailyInputs() {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(["dailyInputs"], "readonly");
      const store = transaction.objectStore("dailyInputs");

      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(new Error("Failed to retrieve all data"));
      };
    });
  }

  // Update daily input
  async updateDailyInput(id, updates) {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(["dailyInputs"], "readwrite");
      const store = transaction.objectStore("dailyInputs");

      // First get the existing data
      const getRequest = store.get(id);

      getRequest.onsuccess = () => {
        const existingData = getRequest.result;
        if (!existingData) {
          reject(new Error("Data not found"));
          return;
        }

        // Merge updates
        const updatedData = {
          ...existingData,
          ...updates,
          updatedAt: new Date().toISOString(),
        };

        // Save updated data
        const putRequest = store.put(updatedData);

        putRequest.onsuccess = () => {
          resolve(updatedData);
        };

        putRequest.onerror = () => {
          reject(new Error("Failed to update data"));
        };
      };

      getRequest.onerror = () => {
        reject(new Error("Failed to retrieve data for update"));
      };
    });
  }

  // Delete daily input
  async deleteDailyInput(id) {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(["dailyInputs"], "readwrite");
      const store = transaction.objectStore("dailyInputs");

      const request = store.delete(id);

      request.onsuccess = () => {
        resolve(true);
      };

      request.onerror = () => {
        reject(new Error("Failed to delete data"));
      };
    });
  }

  // Delete all daily inputs for a specific date and kategori
  async deleteDailyInputsByDate(kategori, tanggal) {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(["dailyInputs"], "readwrite");
      const store = transaction.objectStore("dailyInputs");
      const index = store.index("kategori");

      const request = index.getAll(kategori);

      request.onsuccess = () => {
        const results = request.result;
        const itemsToDelete = results.filter(
          (item) => item.tanggal === tanggal
        );

        let deletedCount = 0;
        let errorCount = 0;

        itemsToDelete.forEach((item) => {
          const deleteRequest = store.delete(item.id);
          deleteRequest.onsuccess = () => {
            deletedCount++;
          };
          deleteRequest.onerror = () => {
            errorCount++;
          };
        });

        transaction.oncomplete = () => {
          resolve({ deletedCount, errorCount });
        };

        transaction.onerror = () => {
          reject(new Error("Failed to delete some data"));
        };
      };

      request.onerror = () => {
        reject(new Error("Failed to retrieve data for deletion"));
      };
    });
  }

  // Save setting
  async saveSetting(key, value) {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(["settings"], "readwrite");
      const store = transaction.objectStore("settings");

      const request = store.put({ key, value });

      request.onsuccess = () => {
        resolve(true);
      };

      request.onerror = () => {
        reject(new Error("Failed to save setting"));
      };
    });
  }

  // Get setting
  async getSetting(key) {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(["settings"], "readonly");
      const store = transaction.objectStore("settings");

      const request = store.get(key);

      request.onsuccess = () => {
        resolve(request.result ? request.result.value : null);
      };

      request.onerror = () => {
        reject(new Error("Failed to get setting"));
      };
    });
  }
}

// Create global instance
const jimpitanDB = new JimpitanDB();
