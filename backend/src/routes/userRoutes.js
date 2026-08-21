const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const upload = require('../config/multerConfig');

// ROTA PARA BUSCAR DADOS DO USUÁRIO ATUAL: GET /api/usuario/atual
router.get('/atual', userController.getAtual);

// ROTAS PARA ATUALIZAR USERNAME, EMAIL, SENHA, FOTO
router.post('/atualizar_username', userController.atualizarUsername);
router.post('/atualizar_email', userController.atualizarEmail);
router.post('/atualizar_senha', userController.atualizarSenha);
router.post('/atualizar_foto_perfil', upload.single('uploadFotodePerfil'), userController.atualizarFotoPerfil);

module.exports = router;