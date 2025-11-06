// [file name]: script.js
// ======= DATA & INIT =======
const kategoriDonatur = {
  kategori1: [
    "Mas Ani",
    "Pak Kholis",
    "Pak Hasyim",
    "Amat",
    "Mbak Is",
    "Dani",
    "Pak Napi",
    "Pak Ipin",
    "Mas Agus BZ",
    "Pak Fat",
    "Pak Ropi",
    "Mas Umam",
    "Pak Kisman",
    "Pak Yanto",
    "Pak Pardi",
    "Pak Salam",
    "Pak Piyan",
    "Pak Slamet",
    "Pak Ibin",
    "Idek",
    "Pak Ngari",
    "Pak Tukhin",
    "Pak Rofiq",
    "Pak Syafak",
    "Pak Jubaidi",
    "Mbak Kholis",
    "Pak Kholiq",
    "Pak Rokhan",
    "Mas Agus",
    "Mas Izin",
    "Pak Abror",
    "Mas Gustaf",
  ],
  kategori2: ["Pak A", "Pak B", "Pak C"],
  kategori3: ["Pak A", "Pak B", "Pak C"],
};

const kategoriLabel = {
  kategori1: "RT Tengah",
  kategori2: "RT Kulon",
  kategori3: "RT Kidul",
};

let dataDonasi = [];

// Track donatur yang sudah diinput per kategori
let donaturTerinput = {
  kategori1: new Set(),
  kategori2: new Set(),
  kategori3: new Set(),
};

// Cache DOM elements
let cachedElements = {};

// Database instance
let db;

// ======= INITIALIZATION =======
document.addEventListener("DOMContentLoaded", async function () {
  try {
    // Initialize database
    db = jimpitanDB;
    await db.init();
    console.log("✅ Database initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize database:", error);
    showNotification("Gagal menginisialisasi penyimpanan offline", false);
  }

  // Initialize cached DOM elements
  initializeCachedElements();

  // Load initial data
  await muatDropdown("kategori1");
  await loadDataHariIni("kategori1");

  // Add event listeners
  setupEventListeners();
});

function initializeCachedElements() {
  cachedElements = {
    tanggalHariIni: document.getElementById("tanggalHariIni"),
    notifikasi: document.getElementById("notifikasi"),
    kategoriDonatur: document.getElementById("kategoriDonatur"),
    donatur: document.getElementById("donatur"),
    pemasukan: document.getElementById("pemasukan"),
    btnTambah: document.getElementById("btnTambah"),
    btnExport: document.getElementById("btnExport"),
    btnHapus: document.getElementById("btnHapus"),
    tabelDonasi: document.getElementById("tabelDonasi"),
    totalDonasi: document.getElementById("totalDonasi"),
    dataStatus: document.getElementById("dataStatus"),
    dataInfo: document.getElementById("dataInfo"),
    dataCount: document.getElementById("dataCount"),
    btnRefresh: document.getElementById("btnRefresh"),
  };
}

function setupEventListeners() {
  cachedElements.btnTambah.addEventListener("click", tambahData);
  cachedElements.btnExport.addEventListener("click", exportData);
  cachedElements.btnHapus.addEventListener("click", hapusDataHariIni);

  cachedElements.kategoriDonatur.addEventListener("change", async function () {
    const kategori = this.value;

    // Tampilkan loading state
    showNotification("🔄 Memuat data...", true);

    // Tunggu sampai data hari ini selesai dimuat
    await loadDataHariIni(kategori);

    // Baru muat dropdown setelah data terinput sudah diketahui
    await muatDropdown(kategori);

    // Sembunyikan loading state
    setTimeout(() => {
      const notif = cachedElements.notifikasi;
      if (notif.textContent.includes("Memuat data")) {
        notif.textContent = "";
        notif.className =
          "mb-4 md:mb-6 text-center p-3 md:p-4 rounded-xl transition-all duration-300";
      }
    }, 1000);
  });

  // Auto-focus on input field
  cachedElements.pemasukan.focus();
}

// ======= DATA LOADING =======
async function loadDataHariIni(kategori) {
  try {
    const today = new Date().toLocaleDateString("id-ID");
    const savedData = await db.getDailyInputs(kategori, today);

    console.log("📥 Loading saved data for today:", savedData);

    dataDonasi = savedData.map((item) => ({
      donatur: item.donatur,
      nominal: item.nominal,
      tanggal: item.tanggal,
      kategori: item.kategori,
      id: item.id, // Store ID for updates
    }));

    // Update donaturTerinput
    donaturTerinput[kategori] = new Set();
    dataDonasi.forEach((item) => {
      donaturTerinput[kategori].add(item.donatur);
    });

    renderTabelTerurut(kategori);
    updateTotalDisplay();
    updateDataCount();

    if (dataDonasi.length > 0) {
      showNotification(`📊 Memuat ${dataDonasi.length} data tersimpan`, true);
    }
  } catch (error) {
    console.error("❌ Error loading data:", error);
    dataDonasi = [];
    donaturTerinput[kategori] = new Set();
    showNotification("Gagal memuat data tersimpan", false);
  }
}

function updateDataCount() {
  if (cachedElements.dataCount) {
    cachedElements.dataCount.textContent = `${dataDonasi.length} data`;
  }
}

// ======= CORE FUNCTIONS =======
async function tambahData() {
  const donatur = cachedElements.donatur.value;
  const nominal = cachedElements.pemasukan.value;
  const kategori = cachedElements.kategoriDonatur.value;

  if (!donatur || donatur === "" || nominal === "") {
    showNotification("Nama dan nominal tidak boleh kosong", false);
    return;
  }

  const tanggal = new Date().toLocaleDateString("id-ID");

  try {
    // Cek apakah donatur sudah ada di dataDonasi
    const existingIndex = dataDonasi.findIndex(
      (item) => item.donatur === donatur
    );

    if (existingIndex !== -1) {
      // Update existing data
      const existingId = dataDonasi[existingIndex].id;
      dataDonasi[existingIndex].nominal = nominal;
      dataDonasi[existingIndex].tanggal = tanggal;

      // Update in database
      if (existingId) {
        await db.updateDailyInput(existingId, { nominal, tanggal });
      }

      showNotification(`✏️ Data ${donatur} diperbarui`, true);
    } else {
      // Tambah data baru
      const newData = { donatur, nominal, tanggal, kategori };
      const newId = await db.saveDailyInput(newData);
      newData.id = newId;

      dataDonasi.push(newData);
      donaturTerinput[kategori].add(donatur);

      // Tampilkan notifikasi berbeda untuk nominal 0
      if (parseInt(nominal) === 0) {
        showNotification(`✅ Data ${donatur} disimpan (tidak mengisi)`, true);
      } else {
        showNotification(`✅ Data ${donatur} berhasil disimpan`, true);
      }
    }

    // Render ulang tabel dengan urutan yang benar
    renderTabelTerurut(kategori);

    // Refresh dropdown untuk menampilkan donatur berikutnya
    await muatDropdown(kategori);

    cachedElements.pemasukan.value = "";
    updateTotalDisplay();
    updateDataCount();

    // Auto-focus kembali ke input nominal untuk input berikutnya
    setTimeout(() => {
      cachedElements.pemasukan.focus();
    }, 100);
  } catch (error) {
    console.error("❌ Error saving data:", error);
    showNotification("Gagal menyimpan data", false);
  }
}

async function exportData() {
  const kategori = cachedElements.kategoriDonatur.value;

  if (dataDonasi.length === 0) {
    showNotification("Tidak ada data untuk diexport", false);
    return;
  }

  try {
    // Get sorted data
    const sortedData = getSortedDataDonasi(kategori);

    // Create CSV content
    let csvContent = "Nama,Nominal,Tanggal,Kategori\n";

    sortedData.forEach((item) => {
      const nominal =
        item.nominal === "0"
          ? "Tidak Mengisi"
          : `Rp ${Number(item.nominal).toLocaleString("id-ID")}`;
      csvContent += `"${item.donatur}","${nominal}","${item.tanggal}","${kategoriLabel[kategori]}"\n`;
    });

    // Calculate total
    const total = sortedData.reduce(
      (sum, item) => sum + Number(item.nominal),
      0
    );
    csvContent += `\n"Total","Rp ${total.toLocaleString("id-ID")}","",""`;

    // Create and download file
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    const today = new Date().toLocaleDateString("id-ID").replace(/\//g, "-");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `data-jimpitan-${kategoriLabel[kategori]}-${today}.csv`
    );
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showNotification(
      `✅ Data berhasil diexport untuk ${kategoriLabel[kategori]}`,
      true
    );
  } catch (error) {
    console.error("❌ Error exporting data:", error);
    showNotification("Gagal mengexport data", false);
  }
}

async function hapusDataHariIni() {
  const kategori = cachedElements.kategoriDonatur.value;
  const today = new Date().toLocaleDateString("id-ID");

  if (dataDonasi.length === 0) {
    showNotification("Tidak ada data untuk dihapus", false);
    return;
  }

  if (
    !confirm(
      `Apakah Anda yakin ingin menghapus semua data hari ini untuk ${kategoriLabel[kategori]}?`
    )
  ) {
    return;
  }

  try {
    // Delete from database
    const result = await db.deleteDailyInputsByDate(kategori, today);

    // Reset local state
    dataDonasi = [];
    donaturTerinput[kategori] = new Set();
    const tbody = cachedElements.tabelDonasi.querySelector("tbody");
    tbody.innerHTML = "";
    updateTotalDisplay();
    updateDataCount();
    await muatDropdown(kategori);

    showNotification("🗑️ Data hari ini berhasil dihapus", true);
  } catch (error) {
    console.error("❌ Error deleting data:", error);
    showNotification("Gagal menghapus data", false);
  }
}

// ======= HELPER FUNCTIONS =======
function showNotification(message, isSuccess = true) {
  const notif = cachedElements.notifikasi;
  notif.textContent = message;
  notif.className =
    "mb-4 md:mb-6 text-center p-3 md:p-4 rounded-xl transition-all duration-300 opacity-100 show";

  if (isSuccess) {
    notif.classList.add("bg-green-50", "border-green-200", "text-green-700");
  } else {
    notif.classList.add("bg-red-50", "border-red-200", "text-red-700");
  }

  setTimeout(() => {
    notif.classList.remove("show");
    setTimeout(() => {
      notif.textContent = "";
      notif.className =
        "mb-4 md:mb-6 text-center p-3 md:p-4 rounded-xl transition-all duration-300";
    }, 300);
  }, 4000);
}

async function muatDropdown(kategori = "kategori1") {
  const select = cachedElements.donatur;
  const names = kategoriDonatur[kategori];

  // Filter hanya donatur yang belum diinput
  const donaturBelumDiinput = names.filter(
    (nama) => !donaturTerinput[kategori].has(nama)
  );

  // Kosongkan dropdown
  select.innerHTML = "";

  if (donaturBelumDiinput.length === 0) {
    // Semua donatur sudah diinput
    const option = new Option("🎉 Semua donatur sudah diinput", "");
    option.disabled = true;
    select.appendChild(option);

    cachedElements.btnTambah.disabled = true;
    cachedElements.btnTambah.querySelector("#btnText").textContent = "Selesai";
    cachedElements.pemasukan.disabled = true;

    showNotification("✅ Semua donatur sudah diinput");
  } else {
    // Tambahkan donatur yang belum diinput
    const fragment = document.createDocumentFragment();

    // Add default option
    const defaultOption = new Option("Pilih Donatur", "");
    defaultOption.disabled = true;
    fragment.appendChild(defaultOption);

    donaturBelumDiinput.forEach((nama) => {
      const option = new Option(nama, nama);
      fragment.appendChild(option);
    });

    select.appendChild(fragment);

    cachedElements.btnTambah.disabled = false;
    cachedElements.btnTambah.querySelector("#btnText").textContent = "Tambah";
    cachedElements.pemasukan.disabled = false;

    // Tampilkan info berapa donatur tersisa
    const totalDonatur = names.length;
    const sudahDiinput = totalDonatur - donaturBelumDiinput.length;
    if (sudahDiinput > 0) {
      showNotification(
        `📝 ${sudahDiinput} donatur sudah diinput, ${donaturBelumDiinput.length} tersisa`
      );
    }
  }
}

function getSortedDataDonasi(kategori) {
  // Buat map untuk quick lookup
  const dataMap = new Map();
  dataDonasi.forEach((item) => {
    dataMap.set(item.donatur, item);
  });

  // Urutkan berdasarkan urutan di kategoriDonatur
  const sortedData = [];
  kategoriDonatur[kategori].forEach((nama) => {
    if (dataMap.has(nama)) {
      sortedData.push(dataMap.get(nama));
    }
  });

  return sortedData;
}

function renderTabelTerurut(kategori) {
  const tbody = cachedElements.tabelDonasi.querySelector("tbody");
  tbody.innerHTML = "";

  const sortedData = getSortedDataDonasi(kategori);

  if (sortedData.length === 0) {
    const row = tbody.insertRow();
    const cell = row.insertCell(0);
    cell.colSpan = 3;
    cell.className = "py-8 text-center text-gray-500";
    cell.innerHTML =
      '<i class="fas fa-inbox text-4xl mb-2 block"></i><span>Tidak ada data untuk ditampilkan</span>';
    return;
  }

  sortedData.forEach((item) => {
    const row = tbody.insertRow();
    row.className = "hover:bg-gray-50 transition-colors";

    const donaturCell = row.insertCell(0);
    donaturCell.className = "py-3 md:py-4 px-4 md:px-6";
    donaturCell.textContent = item.donatur;

    const nominalCell = row.insertCell(1);
    nominalCell.className = "py-3 md:py-4 px-4 md:px-6 text-right font-mono";

    // Tampilkan berbeda untuk nominal 0
    if (parseInt(item.nominal) === 0) {
      nominalCell.textContent = "Tidak Mengisi";
      nominalCell.classList.add("text-gray-400", "italic");
    } else {
      nominalCell.textContent =
        "Rp " + Number(item.nominal).toLocaleString("id-ID");
      nominalCell.classList.remove("text-gray-400", "italic");
    }

    const aksiCell = row.insertCell(2);
    aksiCell.className = "py-3 md:py-4 px-4 md:px-6 text-center";

    const editBtn = document.createElement("button");
    editBtn.innerHTML = '<i class="fas fa-edit"></i>';
    editBtn.className =
      "bg-amber-500 hover:bg-amber-600 text-white p-2 rounded-lg transition duration-200 mx-1";
    editBtn.title = "Edit donasi";
    editBtn.addEventListener("click", () =>
      editRow(row, kategori, item.donatur, item.id)
    );
    aksiCell.appendChild(editBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
    deleteBtn.className =
      "bg-red-500 hover:bg-red-600 text-white p-2 rounded-lg transition duration-200 mx-1";
    deleteBtn.title = "Hapus donasi";
    deleteBtn.addEventListener("click", () =>
      hapusRow(kategori, item.donatur, item.id)
    );
    aksiCell.appendChild(deleteBtn);
  });
}

function updateTotalDisplay() {
  let total = 0;
  dataDonasi.forEach((item) => {
    total += Number(item.nominal);
  });

  const formatted = "Rp " + total.toLocaleString("id-ID");
  cachedElements.totalDonasi.textContent = formatted;
}

function editRow(row, kategori, donaturLama, itemId) {
  const nominalCell = row.cells[1];
  const aksiCell = row.cells[2];
  const currentNominal = nominalCell.textContent.replace(/[Rp\s.]/g, "");

  nominalCell.innerHTML = `<input type="number" id="editInput" value="${currentNominal}" min="0" 
     class="w-24 md:w-32 px-3 py-2 border border-gray-300 rounded text-right font-mono 
            focus:ring-2 focus:ring-blue-500 focus:border-blue-500">`;

  aksiCell.innerHTML = "";

  const saveBtn = document.createElement("button");
  saveBtn.innerHTML = '<i class="fas fa-check"></i>';
  saveBtn.className =
    "bg-emerald-500 hover:bg-emerald-600 text-white p-2 rounded-lg transition duration-200 mx-1";
  saveBtn.title = "Simpan perubahan";
  saveBtn.addEventListener("click", async () => {
    const newNominal = document.getElementById("editInput").value;
    await simpanEdit(kategori, donaturLama, newNominal, itemId);
  });
  aksiCell.appendChild(saveBtn);

  const cancelBtn = document.createElement("button");
  cancelBtn.innerHTML = '<i class="fas fa-times"></i>';
  cancelBtn.className =
    "bg-gray-500 hover:bg-gray-600 text-white p-2 rounded-lg transition duration-200 mx-1";
  cancelBtn.title = "Batal edit";
  cancelBtn.addEventListener("click", () => loadDataHariIni(kategori));
  aksiCell.appendChild(cancelBtn);

  document.getElementById("editInput").focus();
}

async function simpanEdit(kategori, donaturLama, nominalBaru, itemId) {
  try {
    const tanggal = new Date().toLocaleDateString("id-ID");

    if (itemId) {
      // Update in database
      await db.updateDailyInput(itemId, { nominal: nominalBaru, tanggal });
    }

    // Update local data
    const itemIndex = dataDonasi.findIndex((item) => item.id === itemId);
    if (itemIndex !== -1) {
      dataDonasi[itemIndex].nominal = nominalBaru;
      dataDonasi[itemIndex].tanggal = tanggal;
    }

    renderTabelTerurut(kategori);
    updateTotalDisplay();
    await muatDropdown(kategori);

    showNotification(`✅ Data ${donaturLama} berhasil diperbarui`, true);
  } catch (error) {
    console.error("❌ Error updating data:", error);
    showNotification("Gagal memperbarui data", false);
  }
}

async function hapusRow(kategori, donatur, itemId) {
  if (!confirm(`Hapus data ${donatur}?`)) return;

  try {
    if (itemId) {
      // Delete from database
      await db.deleteDailyInput(itemId);
    }

    // Remove from local data
    dataDonasi = dataDonasi.filter((item) => item.id !== itemId);
    donaturTerinput[kategori].delete(donatur);

    renderTabelTerurut(kategori);
    updateTotalDisplay();
    updateDataCount();
    await muatDropdown(kategori);

    showNotification(`🗑️ Data ${donatur} berhasil dihapus`, true);
  } catch (error) {
    console.error("❌ Error deleting row:", error);
    showNotification("Gagal menghapus data", false);
  }
}
