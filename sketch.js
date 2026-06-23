let video;
let handpose;
let predictions = [];

// Koordinat 16 titik (Node) membentuk Angka 8 (Skala pas untuk kanvas 800x600)
const nodes = [
  { x: 400, y: 150 }, // 1. Atas tengah
  { x: 460, y: 170 }, // 2. Kanan atas luar
  { x: 500, y: 230 }, // 3. Kanan atas luar bawah
  { x: 460, y: 290 }, // 4. Kanan tengah menuju silang
  { x: 400, y: 320 }, // 5. Pusat persilangan tengah
  { x: 340, y: 350 }, // 6. Kiri bawah silang
  { x: 300, y: 410 }, // 7. Kiri bawah luar
  { x: 340, y: 470 }, // 8. Bawah tengah kiri
  { x: 400, y: 490 }, // 9. Bawah tengah
  { x: 460, y: 470 }, // 10. Bawah tengah kanan
  { x: 500, y: 410 }, // 11. Kanan bawah luar
  { x: 460, y: 350 }, // 12. Kanan bawah silang ke tengah
  { x: 400, y: 320 }, // 13. Pusat persilangan tengah (lagi)
  { x: 340, y: 290 }, // 14. Kiri atas menuju silang
  { x: 300, y: 230 }, // 15. Kiri atas luar
  { x: 340, y: 170 }  // 16. Kiri atas luar atas
];

let currentTargetIndex = 0; // Mulai dari Node pertama (Index 0)
let pulseRadius = 15;
let pulseGrow = true;

function setup() {
  // Membuat kanvas berukuran besar dan memasukkannya ke div id 'canvas-holder'
  let canvas = createCanvas(800, 600);
  canvas.parent('canvas-holder');

  // Menyalakan webcam
  video = createCapture(VIDEO);
  video.size(800, 600);
  video.hide(); // Sembunyikan elemen video HTML bawaan agar tidak double

  // Inisialisasi AI Handpose
  handpose = ml5.handpose(video, modelReady);

  // Event listener ketika AI mendeteksi tangan
  handpose.on("predict", results => {
    predictions = results;
  });
}

function modelReady() {
  console.log("Model AI Siap!");
  document.getElementById("status-kamera").innerText = "Aktif / Siap";
  document.getElementById("status-kamera").className = "ready";
}

function draw() {
  background(11, 17, 30);

  // Menggambar video webcam secara mirror (kiri-kanan) secara transparan di latar belakang
  push();
  translate(width, 0);
  scale(-1, 1);
  tint(255, 45); // Nilai opacity 45 membuat video samar dan estetik
  image(video, 0, 0, width, height);
  pop();

  // Gambar semua jalur garis abu-abu samar terlebih dahulu
  stroke(30, 41, 59);
  strokeWeight(4);
  noFill();
  beginShape();
  for (let n of nodes) {
    vertex(n.x, n.y);
  }
  endShape(CLOSE);

  // Gambar jalur yang sudah berhasil diselesaikan (warna Cyan menyala)
  stroke(56, 189, 248);
  strokeWeight(5);
  noFill();
  beginShape();
  for (let i = 0; i <= currentTargetIndex; i++) {
    vertex(nodes[i].x, nodes[i].y);
  }
  endShape();

  // Gambar titik-titik node standar (Abu-abu)
  noStroke();
  fill(148, 163, 184);
  for (let i = 0; i < nodes.length; i++) {
    ellipse(nodes[i].x, nodes[i].y, 12, 12);
  }

  // Efek Berkedip/Pulse untuk Target Node Aktif saat ini
  if (pulseGrow) {
    pulseRadius += 0.4;
    if (pulseRadius > 22) pulseGrow = false;
  } else {
    pulseRadius -= 0.4;
    if (pulseRadius < 14) pulseGrow = true;
  }

  // Gambar Target Node Aktif (Emas/Cyan Glowing)
  let targetNode = nodes[currentTargetIndex];
  fill(34, 211, 238, 150);
  ellipse(targetNode.x, targetNode.y, pulseRadius + 10, pulseRadius + 10);
  fill(255, 255, 255);
  ellipse(targetNode.x, targetNode.y, 10, 10);

  // Update Teks Status Target Node di Sidebar HTML
  document.getElementById("target-node").innerText = `NODE ${currentTargetIndex + 1} / ${nodes.length}`;

  // PROSES TRACKING JARI OLEH AI
  if (predictions.length > 0) {
    document.getElementById("status-hand").innerText = "TERDETEKSI";
    document.getElementById("status-hand").className = "ready";

    let hand = predictions[0];
    
    // Ambil titik koordinat Ujung Jari Telunjuk (Index 8 pada Handpose Landmarks)
    let indexFingerTip = hand.landmarks[8];
    
    // Karena video kita balik (mirror), balikkan juga koordinat X deteksi AI agar presisi
    let fingerX = width - indexFingerTip[0];
    let fingerY = indexFingerTip[1];

    // Gambar pointer penunjuk lokasi jari Anda di layar
    fill(236, 72, 153); // Warna pink neon
    stroke(255, 255, 255);
    strokeWeight(2);
    ellipse(fingerX, fingerY, 18, 18);

    // Hitung jarak (distance) antara Jari dan Target Node aktif
    let d = dist(fingerX, fingerY, targetNode.x, targetNode.y);

    // Jika jarak lebih kecil dari 25 pixel (Artinya jari menyentuh lingkaran target)
    if (d < 25) {
      if (currentTargetIndex < nodes.length - 1) {
        currentTargetIndex++; // Lanjut ke node berikutnya
      } else {
        // Jika sudah sampai node ke-16, reset kembali ke awal (Selesai 1 siklus angka 8)
        currentTargetIndex = 0;
      }
    }
  } else {
    document.getElementById("status-hand").innerText = "TANGAN TIDAK TERDETEKSI";
    document.getElementById("status-hand").className = "error";
  }
}