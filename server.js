const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Configuration
const PORT = process.env.PORT || 5000;
// Default to IPv4 loopback to avoid IPv6 (::1) connection refusals on Windows
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/road_condition_db';
const UPLOAD_FOLDER = 'uploads';
const MAX_FILE_SIZE = 16 * 1024 * 1024;

// Fail fast if MongoDB is unavailable instead of buffering commands
mongoose.set('bufferCommands', false);

// Create uploads folder if it doesn't exist
if (!fs.existsSync(UPLOAD_FOLDER)) {
  fs.mkdirSync(UPLOAD_FOLDER, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static(UPLOAD_FOLDER));

// Set view engine
app.set('view engine', 'html');
app.set('views', path.join(__dirname, 'templates'));
app.engine('html', (filepath, options, callback) => {
  fs.readFile(filepath, (err, content) => {
    if (err) return callback(err);
    const rendered = content.toString();
    return callback(null, rendered);
  });
});

// MongoDB Connection
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000
})
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.log('❌ MongoDB connection error:', err));

function isMongoConnected() {
  return mongoose.connection.readyState === 1;
}

// Prediction Schema
const predictionSchema = new mongoose.Schema({
  userId: { type: String, default: 'anonymous' },
  filename: String,
  filepath: String,
  location: String,
  predictedClass: String,
  confidence: Number,
  allPredictions: {
    good: Number,
    poor: Number,
    satisfactory: Number,
    very_poor: Number
  },
  timestamp: { type: Date, default: Date.now },
  imageBase64: String
}, { bufferCommands: false });

const Prediction = mongoose.model('Prediction', predictionSchema);

// User Schema
const userSchema = new mongoose.Schema({
  userId: { type: String, unique: true },
  name: String,
  email: String,
  organization: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { bufferCommands: false });

const User = mongoose.model('User', userSchema);

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_FOLDER);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    cb(null, `${timestamp}_${file.originalname}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/bmp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file format'));
    }
  }
});

// Resolve Python executable, preferring the project venv when available
function getPythonExecutable() {
  const candidates = [
    process.env.PYTHON_PATH,
    path.join(__dirname, '.venv', 'Scripts', 'python.exe'), // Windows venv
    path.join(__dirname, '.venv', 'bin', 'python'), // POSIX venv
    'python',
    'python3'
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (candidate.includes('python') && fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return 'python';
}

// Python prediction function
function predictRoadCondition(imagePath) {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(__dirname, 'predict.py');
    const pythonPath = getPythonExecutable();
    const python = spawn(pythonPath, [pythonScript, imagePath]);

    let output = '';
    let error = '';

    python.stdout.on('data', (data) => {
      output += data.toString();
    });

    python.stderr.on('data', (data) => {
      error += data.toString();
    });

    python.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(error || `Prediction failed (exit ${code})`));
      }

      try {
        const result = JSON.parse(output);
        resolve(result);
      } catch (e) {
        reject(new Error(`Failed to parse prediction result: ${e.message}. Raw: ${output}`));
      }
    });

    python.on('error', (err) => {
      reject(new Error(`Failed to start Python process: ${err.message}`));
    });
  });
}

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'templates', 'index.html'));
});

app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    classes: ['good', 'poor', 'satisfactory', 'very_poor']
  });
});

app.post('/api/predict', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const userId = req.body.userId || 'anonymous';
    const location = req.body.location || 'Unknown';

    // Call Python prediction
    const result = await predictRoadCondition(req.file.path);

    // Read image and convert to base64
    const imageBuffer = fs.readFileSync(req.file.path);
    const imageBase64 = imageBuffer.toString('base64');

    let savedPrediction = null;

    // Store in MongoDB only if connected; otherwise return prediction without persistence
    if (isMongoConnected()) {
      const prediction = new Prediction({
        userId,
        filename: req.file.filename,
        filepath: req.file.path,
        location,
        predictedClass: result.predicted_class,
        confidence: result.confidence,
        allPredictions: result.all_predictions,
        imageBase64
      });

      savedPrediction = await prediction.save();
    } else {
      console.warn('MongoDB not connected; returning prediction without saving');
    }

    res.json({
      success: true,
      predictionId: savedPrediction ? savedPrediction._id : null,
      data: {
        predictedClass: result.predicted_class,
        confidence: result.confidence,
        allPredictions: result.all_predictions,
        classInfo: result.class_info,
        image: `data:image/${req.file.mimetype.split('/')[1]};base64,${imageBase64}`
      }
    });

  } catch (error) {
    console.error('Prediction error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Prediction failed'
    });
  }
});

app.get('/api/predictions', async (req, res) => {
  try {
    if (!isMongoConnected()) {
      return res.status(503).json({ success: false, error: 'MongoDB not connected' });
    }

    const userId = req.query.userId;
    const limit = parseInt(req.query.limit) || 10;
    const skip = parseInt(req.query.skip) || 0;

    const query = userId ? { userId } : {};
    const predictions = await Prediction.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip);

    const total = await Prediction.countDocuments(query);

    // Remove base64 data for list view
    const cleanPredictions = predictions.map(p => ({
      _id: p._id,
      userId: p.userId,
      filename: p.filename,
      location: p.location,
      predictedClass: p.predictedClass,
      confidence: p.confidence,
      timestamp: p.timestamp
    }));

    res.json({
      success: true,
      data: cleanPredictions,
      total,
      limit,
      skip
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.get('/api/predictions/:id', async (req, res) => {
  try {
    if (!isMongoConnected()) {
      return res.status(503).json({ success: false, error: 'MongoDB not connected' });
    }

    const prediction = await Prediction.findById(req.params.id);

    if (!prediction) {
      return res.status(404).json({
        success: false,
        error: 'Prediction not found'
      });
    }

    res.json({
      success: true,
      data: prediction
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.delete('/api/predictions/:id', async (req, res) => {
  try {
    if (!isMongoConnected()) {
      return res.status(503).json({ success: false, error: 'MongoDB not connected' });
    }

    const result = await Prediction.findByIdAndDelete(req.params.id);

    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Prediction not found'
      });
    }

    res.json({
      success: true,
      message: 'Prediction deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    if (!isMongoConnected()) {
      return res.status(503).json({ success: false, error: 'MongoDB not connected' });
    }

    const userId = req.query.userId;
    const query = userId ? { userId } : {};

    const totalPredictions = await Prediction.countDocuments(query);

    const classDistribution = {};
    const classes = ['good', 'poor', 'satisfactory', 'very_poor'];
    for (const cls of classes) {
      const count = await Prediction.countDocuments({ ...query, predictedClass: cls });
      classDistribution[cls] = count;
    }

    const avgResult = await Prediction.aggregate([
      { $match: query },
      { $group: { _id: null, avgConfidence: { $avg: '$confidence' } } }
    ]);

    const avgConfidence = avgResult.length > 0 ? avgResult[0].avgConfidence : 0;

    res.json({
      success: true,
      data: {
        totalPredictions,
        classDistribution,
        averageConfidence: Math.round(avgConfidence * 100) / 100
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/api/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { name, email, organization } = req.body;

    const user = await User.findOneAndUpdate(
      { userId },
      { name, email, organization, updatedAt: new Date() },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      message: 'User created/updated successfully',
      data: user
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📁 Upload folder: ${UPLOAD_FOLDER}`);
  console.log(`🗄️  MongoDB: ${MONGODB_URI}`);
});
