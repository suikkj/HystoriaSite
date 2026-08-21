const express = require('express');
const router = express.Router();

const speciesData = require('../config/gameData/speciesData');
const classesData = require('../config/gameData/classesData');
const backgroundsData = require('../config/gameData/backgroundsData');
const skillsData = require('../config/gameData/skillsData');

// GET /api/data/species
router.get('/species', (req, res) => {
  res.json(speciesData);
});

// GET /api/data/classes
router.get('/classes', (req, res) => {
  res.json(classesData);
});

// GET /api/data/backgrounds
router.get('/backgrounds', (req, res) => {
  res.json(backgroundsData);
});

// GET /api/data/skills
router.get('/skills', (req, res) => {
  res.json(skillsData);
});

module.exports = router;
