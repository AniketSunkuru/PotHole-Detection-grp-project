# 🛣️ Road Condition Detector - Professional Web Application

A production-ready AI-powered road condition detection system built with **Node.js, Express, MongoDB, and TensorFlow**.

---

## 📋 Project Overview

This is a professional infrastructure assessment tool that uses deep learning to classify road conditions into 4 categories:

- ✅ **Good** - Excellent road quality, no maintenance needed
- ⚠️ **Satisfactory** - Acceptable condition, minor maintenance recommended
- ⚠️ **Poor** - Poor condition, maintenance required soon
- 🚨 **Very Poor** - Critical condition, urgent repairs needed

---

## 🏗️ Architecture

```
Frontend (HTML/CSS/JavaScript)
        ↓
Node.js/Express Server
        ↓
Python ML Service (TensorFlow)
        ↓
MongoDB Database
```

---

## 📦 Tech Stack

| Component | Technology |
|-----------|------------|
| **Backend** | Node.js + Express |
| **Frontend** | HTML5 + CSS3 + Vanilla JavaScript |
| **ML Model** | TensorFlow/Keras (MobileNetV2) |
| **Database** | MongoDB |
| **Image Processing** | Python + OpenCV |

---

## 🚀 Quick Start

### Prerequisites

You need to have installed:
- **Node.js** (v14+) - [Download](https://nodejs.org)
- **Python** (v3.8+) - [Download](https://www.python.org)
- **MongoDB** (running locally) - [Download](https://www.mongodb.com/try/download/community)

### Installation & Running

#### Option 1: Automatic (Windows Batch Script)
Simply double-click: **`start.bat`**

The script will:
1. Check for Node.js and MongoDB
2. Install npm dependencies
3. Start the server automatically
4. Open the web app

#### Option 2: Manual Installation

**Step 1: Install Python dependencies**
```powershell
python -m pip install tensorflow opencv-python
```

**Step 2: Install Node.js dependencies**
```powershell
npm install
```

**Step 3: Ensure MongoDB is running**
```powershell
# If MongoDB is installed locally
mongod
```

**Step 4: Start the server**
```powershell
node server.js
```

**Step 5: Open in browser**
Visit: `http://localhost:5000`

---

## 📂 Project Structure

```
ML_Project/
├── server.js                    # Express server (main backend)
├── predict.py                   # Python ML prediction script
├── package.json                 # Node.js dependencies
├── start.bat                    # Windows startup script
├── pothole_mobilenetv2_model.h5 # Pre-trained ML model
├── public/
│   ├── style.css               # Main stylesheet
│   └── script.js               # Frontend JavaScript
├── templates/
│   └── index.html              # Main HTML page
└── uploads/                    # Uploaded images directory
```

---

## 💻 How to Use the Website

### 1️⃣ Upload an Image
- Click the upload box or drag & drop a road image
- Supported formats: JPG, PNG, BMP
- Max size: 16 MB

### 2️⃣ Get Instant Predictions
- The AI analyzes the image in real-time
- Displays road condition classification
- Shows confidence percentage

### 3️⃣ View Detailed Analysis
- See breakdown of all 4 conditions
- Get maintenance recommendations
- View prediction history

### 4️⃣ Track History
- All predictions stored in MongoDB
- Filter by User ID
- View statistics and trends

---

## 📊 API Endpoints

### Prediction
```
POST /api/predict
Form Data:
  - file: Image file
  - user_id: User identifier (optional)
  - location: Road location (optional)

Response:
{
  "success": true,
  "predictionId": "...",
  "data": {
    "predictedClass": "good",
    "confidence": 95.23,
    "allPredictions": {...},
    "classInfo": {...}
  }
}
```

### History
```
GET /api/predictions
Query Params:
  - user_id: Filter by user (optional)
  - limit: Records per page (default: 10)
  - skip: Pagination offset (default: 0)
```

### Statistics
```
GET /api/stats
Query Params:
  - user_id: Filter by user (optional)

Response:
{
  "totalPredictions": 25,
  "classDistribution": {...},
  "averageConfidence": 91.5
}
```

---

## 🔧 Configuration

### MongoDB Connection
Default: `mongodb://localhost:27017/road_condition_db`

To change, set environment variable:
```powershell
$env:MONGODB_URI="your_mongodb_uri"
```

### Server Port
Default: `5000`

To change, set environment variable:
```powershell
$env:PORT="8000"
```

---

## 🎯 Features

✅ **Real-Time Predictions** - Instant AI analysis on image upload
✅ **Beautiful UI** - Professional, responsive design
✅ **Data Persistence** - MongoDB stores all predictions
✅ **Statistics** - View trends and analysis
✅ **Mobile Responsive** - Works on all devices
✅ **Drag & Drop** - Easy file upload interface
✅ **History Tracking** - View all past predictions
✅ **Maintenance Recommendations** - Actionable insights

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| **"mongoose is not defined"** | Run `npm install` |
| **"Cannot find module"** | Check all node_modules installed: `npm install` |
| **MongoDB connection error** | Ensure MongoDB is running: `mongod` |
| **Model not found** | Verify `pothole_mobilenetv2_model.h5` is in project root |
| **Port 5000 already in use** | Change PORT environment variable or close other applications |
| **Python not found** | Install Python or add to PATH |

---

## 📈 Performance

- **Model Load Time**: ~60 seconds (first time)
- **Prediction Time**: ~2-5 seconds
- **Image Sizes**: Up to 16 MB
- **Concurrent Users**: 10+ (depends on server specs)

---

## 🔒 Security Considerations

- File size limited to 16 MB
- Only image formats allowed (JPG, PNG, BMP)
- Input sanitization on all fields
- CORS enabled for same-origin requests

---

## 📦 Deployment

### Production Checklist
- [ ] Set `NODE_ENV=production`
- [ ] Use environment variables for sensitive data
- [ ] Configure proper MongoDB authentication
- [ ] Set up reverse proxy (Nginx/Apache)
- [ ] Enable HTTPS/SSL
- [ ] Configure firewall rules
- [ ] Set up monitoring and logging
- [ ] Regular backups of MongoDB

### Deploy to Heroku
```powershell
# Create Procfile
echo "web: node server.js" > Procfile

# Push to Heroku
git push heroku main
```

---

## 📝 API Documentation Details

### Prediction Request Example
```javascript
const formData = new FormData();
formData.append('file', imageFile);
formData.append('user_id', 'engineer_123');
formData.append('location', 'Highway 101');

const response = await fetch('/api/predict', {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log(result.data.predictedClass);
```

---

## 🤝 Contributing

To contribute:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

## 📄 License

MIT License - Feel free to use this project

---

## 📧 Support & Contact

For questions or issues:
- Check the troubleshooting section
- Review error messages in browser console
- Check server logs in terminal

---

## 🎓 Learning Resources

- [Node.js Documentation](https://nodejs.org/docs)
- [Express.js Guide](https://expressjs.com)
- [MongoDB Manual](https://docs.mongodb.com/manual)
- [TensorFlow Python API](https://www.tensorflow.org/api_docs)

---

**Built with ❤️ using Node.js, Express, MongoDB & TensorFlow**

Last Updated: March 2026 | Version: 1.0.0
