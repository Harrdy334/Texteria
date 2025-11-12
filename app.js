const fileInput = document.getElementById("fileInput");
const dropArea = document.getElementById("dropArea");
const extractBtn = document.getElementById("extractBtn");
const clearBtn = document.getElementById("clearBtn");
const loader = document.getElementById("progressContainer");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const output = document.getElementById("output");
const resultText = document.getElementById("resultText");
const copyBtn = document.getElementById("copyBtn");
const themeSwitch = document.getElementById("themeSwitch");

let selectedFile = null;

// Drag & drop events
["dragenter","dragover"].forEach(evt=>{
  dropArea.addEventListener(evt, e=>{ e.preventDefault(); dropArea.classList.add("dragover"); });
});
["dragleave","drop"].forEach(evt=>{
  dropArea.addEventListener(evt, e=>{ e.preventDefault(); dropArea.classList.remove("dragover"); });
});
dropArea.addEventListener("drop", e=>{
  const dt = e.dataTransfer;
  if(dt.files.length) handleFile(dt.files[0]);
});

fileInput.addEventListener("change", e=> handleFile(e.target.files[0]));

function handleFile(file){
  selectedFile = file;
  dropArea.querySelector("p").textContent = file.name;
}

// Light/Dark theme toggle
themeSwitch.addEventListener("change", ()=>{
  document.body.classList.toggle("light");
});

// Clear button
clearBtn.addEventListener("click", ()=>{
  selectedFile = null;
  fileInput.value = "";
  dropArea.querySelector("p").textContent = "Drag & Drop your file here";
  output.style.display = "none";
  loader.style.display = "none";
  progressBar.style.width = "0%";
  resultText.value = "";
});

// Copy button
copyBtn.addEventListener("click", ()=>{
  navigator.clipboard.writeText(resultText.value);
  copyBtn.textContent = "Copied!";
  setTimeout(()=>copyBtn.textContent="Copy Text",2000);
});

// Extract Text
extractBtn.addEventListener("click", async ()=>{
  if(!selectedFile) return alert("Please choose a file first!");
  output.style.display = "none";
  loader.style.display = "block";
  progressBar.style.width = "0%";
  progressText.textContent = "Starting OCR...";
  let ext = selectedFile.name.split(".").pop().toLowerCase();

  try{
    if(["png","jpg","jpeg"].includes(ext)){
      await extractImage(selectedFile);
    } else if(ext === "pdf"){
      await extractPDF(selectedFile);
    } else if(ext === "txt"){
      const text = await selectedFile.text();
      displayText(text);
    } else {
      throw new Error("Unsupported file type!");
    }
  }catch(err){
    alert(err.message);
    loader.style.display = "none";
  }
});

async function extractImage(file){
  const reader = new FileReader();
  reader.onload = async ()=>{
    const {data:{text}} = await Tesseract.recognize(reader.result, 'eng', {
      logger: m=>{
        if(m.status==="recognizing text") {
          progressBar.style.width = `${Math.round(m.progress*100)}%`;
          progressText.textContent = `Progress: ${Math.round(m.progress*100)}%`;
        }
      }
    });
    displayText(text);
  };
  reader.readAsDataURL(file);
}

async function extractPDF(file){
  const reader = new FileReader();
  reader.onload = async ()=>{
    const typedArray = new Uint8Array(reader.result);
    const pdf = await pdfjsLib.getDocument(typedArray).promise;
    let textContent = "";
    for(let i=1;i<=pdf.numPages;i++){
      const page = await pdf.getPage(i);
      const text = await page.getTextContent();
      textContent += text.items.map(item=>item.str).join(" ")+"\n\n";
      let prog = Math.round((i/pdf.numPages)*100);
      progressBar.style.width = prog+"%";
      progressText.textContent = `Page ${i}/${pdf.numPages} (${prog}%)`;
      await new Promise(r=>setTimeout(r,100)); // for smoother UI
    }
    displayText(textContent);
  };
  reader.readAsArrayBuffer(file);
}

function displayText(text){
  loader.style.display = "none";
  output.style.display = "block";
  resultText.value = text.trim() || "No text detected.";
}
