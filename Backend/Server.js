const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors());

// Koneksi ke MongoDB Atlas
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.log(err));

// Schema User
const userSchema = new mongoose.Schema({
  username: String,
  password: String,
  role: String // "supplier" atau "pembelian"
});
const User = mongoose.model("User", userSchema);

// Schema File
const fileSchema = new mongoose.Schema({
  filename: String,
  path: String,
  uploadedBy: String,
  uploadDate: { type: Date, default: Date.now }
});
const File = mongoose.model("File", fileSchema);

// Multer untuk upload file
const storage = multer.diskStorage({
  destination: "./uploads",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});
const upload = multer({ storage });

// Endpoint Login
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username, password });
  if (!user) return res.status(401).json({ message: "Login gagal" });
  res.json({ role: user.role });
});

// Endpoint Upload Dokumen (hanya supplier)
app.post("/upload", upload.single("file"), async (req, res) => {
  const { uploadedBy } = req.body;
  const newFile = new File({
    filename: req.file.filename,
    path: req.file.path,
    uploadedBy
  });
  await newFile.save();
  res.json({ message: "File berhasil diupload" });
});

// Endpoint Menampilkan File (untuk pembelian)
app.get("/files", async (req, res) => {
  const files = await File.find();
  res.json(files);
});

// Endpoint untuk Download
app.get("/download/:filename", (req, res) => {
  const filePath = path.join(__dirname, "uploads", req.params.filename);
  res.download(filePath);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
