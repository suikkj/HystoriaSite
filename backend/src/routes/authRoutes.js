const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// ROTA DE LOGIN: POST /auth/login
router.post('/login', authController.login);

// ROTA DE REGISTRO: POST /auth/registrar
router.post('/registrar', authController.registrar);

// ROTA DE LOGOUT: POST /auth/logout
router.post('/logout', authController.logout);

// ROTA DE RECUPERAÇÃO DE SENHA: POST /auth/recuperar-senha
router.post('/recuperar-senha', authController.recuperarSenha);

module.exports = router;