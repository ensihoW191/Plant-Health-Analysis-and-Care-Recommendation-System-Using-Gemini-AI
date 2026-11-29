require("dotenv").config();
const connectDB = require("./config/db");
const express = require("express");
const authRoutes = require("./routes/authRoutes");
const plantRoutes = require("./routes/plantRoutes");
const analysisRoutes = require("./routes/analysisRoutes");
const protect = require("./middleware/authMiddleware");
const Plant = require("./models/Plant");
const PlantAnalysis = require("./models/PlantAnalysis");
const mongoose = require("mongoose");
const multer = require("multer");
const PDFDocument = require("pdfkit");
const sharp = require("sharp");
const fs = require("fs");
const fsPromises = fs.promises;
const path = require("path");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const port = process.env.PORT || 5000;

//configure multer
const upload = multer({ dest: "upload/" });
app.use(express.json({ limit: "10mb" }));

app.use("/api/auth", authRoutes);
app.use("/api/plants", plantRoutes);
app.use("/api/analyses", analysisRoutes);

//initialize Google Gen AI
const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.use(express.static("public"));

//routes
//analyze
app.post("/analyze", protect, upload.single("image"), async (req, res) => {
  let imagePath;

  try {
    const { plantId } = req.body;

    // Check whether an image was uploaded
    if (!req.file) {
      return res.status(400).json({
        error: "No image file uploaded",
      });
    }

    // Validate plant ID
    if (!plantId || !mongoose.Types.ObjectId.isValid(plantId)) {
      return res.status(400).json({
        error: "Please select a valid plant.",
      });
    }

    // Verify that the plant belongs to the logged-in user
    const plant = await Plant.findOne({
      _id: plantId,
      user: req.userId,
    });

    if (!plant) {
      return res.status(404).json({
        error: "Plant not found.",
      });
    }

    imagePath = req.file.path;

    // Convert uploaded image into Base64
    const imageData = await fsPromises.readFile(imagePath, {
      encoding: "base64",
    });

    // Generate plant analysis using Gemini
    const result = await genAI.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          text: `
You are an expert botanist, plant physiologist, and plant health assessment specialist.

Your task is to analyze the uploaded plant image and provide a scientifically informed, comprehensive, and practical botanical assessment.

IMPORTANT GUIDELINES:
1. Use accurate botanical and biological terminology.
2. Explain scientific terms in simple language wherever necessary.
3. Base observations strictly on visible evidence in the image.
4. Clearly distinguish directly observable symptoms from possible explanations.
5. Never claim a disease, pest infestation, or nutrient deficiency with certainty unless the image provides sufficient evidence.
6. If plant identification is uncertain, mention the uncertainty and provide the most likely possibilities.
7. Do not invent characteristics or environmental conditions that cannot be determined from the image.
8. Provide detailed but relevant explanations rather than generic statements.
9. Tailor care recommendations to the identified plant whenever possible.
10. If an assessment cannot be made from the image, explicitly state that additional information is required.

STRUCTURE YOUR RESPONSE USING THE FOLLOWING SECTIONS:

1. PLANT IDENTIFICATION
- Common name
- Scientific name (binomial nomenclature)
- Botanical family
- Identification confidence
- Brief explanation of identifying features

2. BOTANICAL CHARACTERISTICS
- Leaf shape, arrangement, texture, colour, and venation, where visible
- Stem and growth characteristics
- Flowers, fruits, or other visible structures, if present
- General growth habit

3. PLANT HEALTH ASSESSMENT
- Overall visible health condition
- Leaf condition and colour
- Signs of healthy growth
- Any visible abnormalities, damage, or stress symptoms

4. SYMPTOM AND POSSIBLE CAUSE ANALYSIS
- Describe each visible symptom.
- Explain its possible biological or physiological causes.
- Consider environmental stress, pests, diseases, and nutrient-related issues where relevant.
- Distinguish confirmed observations from possible diagnoses.
- Mention when further inspection is necessary.

5. WATER REQUIREMENTS
- General watering requirements
- Soil moisture considerations
- Signs of overwatering and underwatering
- Practical watering recommendations

6. LIGHT AND ENVIRONMENTAL REQUIREMENTS
- Preferred light conditions
- Temperature requirements, if known
- Humidity preferences, if known
- Suitable growing environment

7. SOIL AND NUTRIENT REQUIREMENTS
- Suitable soil characteristics
- Drainage requirements
- Relevant nutrient requirements
- Fertilization recommendations

8. CARE AND IMPROVEMENT RECOMMENDATIONS
- Immediate actions, if any problems are visible
- Recommended watering and light adjustments
- Pruning or maintenance recommendations
- Steps to support healthy growth

9. PREVENTION AND LONG-TERM MAINTENANCE
- Common pests and diseases associated with this plant, where known
- Preventive care practices
- Regular monitoring recommendations

10. INTERESTING BOTANICAL FACTS
- Relevant scientific or ecological facts
- Distinctive adaptations or characteristics
- Other interesting information about the species

11. FINAL ASSESSMENT
- Concise summary of the plant's condition
- Most important recommended actions
- Any limitations of the image-based assessment

FORMATTING REQUIREMENTS:
- Use clear section headings.
- Use bullet points for individual observations and recommendations.
- Use complete, informative sentences.
- Include scientific names in italics where supported by formatting.
- Avoid unnecessary repetition.
- Do not use tables.
- Keep the response comprehensive, organized, readable, and scientifically grounded.
- Do not provide unsupported diagnoses or fabricated measurements.

Remember: An image-based assessment has limitations. Do not pretend to know details that cannot be established visually.
  `,
        },

        {
          inlineData: {
            mimeType: req.file.mimetype,
            data: imageData,
          },
        },
      ],
    });

    const plantInfo = result.text;

    // Save analysis in MongoDB
    await PlantAnalysis.create({
      plant: plant._id,
      user: req.userId,
      analysisResult: plantInfo,
      image: `data:${req.file.mimetype};base64,${imageData}`,
    });

    // Send analysis and image back to frontend
    res.json({
      result: plantInfo,
      image: `data:${req.file.mimetype};base64,${imageData}`,
    });
  } catch (error) {
    console.error("Error analyzing image:", error);

    res.status(500).json({
      error: "An error occurred while analyzing the image.",
    });
  } finally {
    // Always attempt to delete the temporary uploaded file
    if (imagePath) {
      try {
        await fsPromises.unlink(imagePath);
      } catch (cleanupError) {
        console.error("Unable to delete temporary image:", cleanupError);
      }
    }
  }
});

//download pdf
app.post("/download", express.json(), async (req, res) => {
  const { result, image } = req.body;
  try {
    //Ensure the reports directory exists
    const reportsDir = path.join(__dirname, "reports");
    await fsPromises.mkdir(reportsDir, { recursive: true });
    //generate pdf
    const filename = `plant_analysis_report_${Date.now()}.pdf`;
    const filePath = path.join(reportsDir, filename);
    const writeStream = fs.createWriteStream(filePath);
    const doc = new PDFDocument();
    doc.pipe(writeStream);
    // Add content to the PDF
    doc.fontSize(24).text("Plant Analysis Report", {
      align: "center",
    });
    doc.moveDown();
    doc.fontSize(24).text(`Date: ${new Date().toLocaleDateString()}`);
    doc.moveDown();
    doc.fontSize(14).text(result, { align: "left" });
    //insert image to the pdf
    if (image) {
      console.log("Image received", image.substring(0, 50));

      const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");

      //convert the image to JPEG format using sharp
      const jpegBuffer = await sharp(buffer).jpeg().toBuffer();

      // Start a new page for the image
      doc.addPage();

      doc.moveDown();

      doc.fontSize(18).text("Plant Image", {
        align: "center",
      });

      doc.moveDown();

      doc.image(jpegBuffer, {
        fit: [500, 400],
        align: "center",
      });
    }
    doc.end();
    //wait for the pdf to be created
    await new Promise((resolve, reject) => {
      writeStream.on("finish", resolve);
      writeStream.on("error", reject);
    });
    res.download(filePath, (err) => {
      if (err) {
        res.status(500).json({ error: "Error downloading the PDF report" });
      }
      fsPromises.unlink(filePath);
    });
  } catch (error) {
    console.error("Error generating PDF report:", error);
    res
      .status(500)
      .json({ error: "An error occurred while generating the PDF report" });
  }
});

// //start the server
// app.listen(port, () => {
//   console.log(`Listening on port ${port}`);
// });

const startServer = async () => {
  await connectDB();

  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
};

startServer();
