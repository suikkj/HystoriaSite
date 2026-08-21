const express = require('express');
const router = express.Router();
const campanhasController = require('../controllers/campanhasController');
const upload = require('../config/multerConfig');

// ROTA PARA LISTAR CAMPANHAS DO MESTRE: GET /api/campanhas
router.get('/', campanhasController.listarCampanhas);

// ROTA PARA CRIAR CAMPANHA: POST /api/campanhas
router.post('/', upload.single('imagem'), campanhasController.criarCampanha);

// ROTA PARA VER UMA CAMPANHA ESPECÍFICA: GET /api/campanhas/:uuid
router.get('/:uuid', campanhasController.buscarCampanhaPorId);

module.exports = router;