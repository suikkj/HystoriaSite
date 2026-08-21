require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');

const autenticarUsuario = require('./src/middleware/autenticacao');
const errorHandler = require('./src/middleware/errorHandler');

const authRoutes = require('./src/routes/authRoutes');
const userRoutes = require('./src/routes/userRoutes');
const campanhaRoutes = require('./src/routes/campanhasRoutes');
const fichaRoutes = require('./src/routes/fichaRoutes');
const dataRoutes = require('./src/routes/dataRoutes');

const app = express();

// --- Middlewares ---
app.use(cors({
  origin: [process.env.CORS_ORIGIN || 'http://localhost:5173', 'http://localhost:5174'],
  credentials: true
}));

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// --- Rotas ---
app.get('/', (req, res) => {
  res.send('Backend is running');
});

app.use('/api/data', dataRoutes);
app.use('/auth', authRoutes);
app.use('/api/usuario', autenticarUsuario, userRoutes);
app.use('/api/campanhas', autenticarUsuario, campanhaRoutes);
app.use('/api/fichas', autenticarUsuario, fichaRoutes);

// --- Tratamento de Erros ---
app.use(errorHandler);

module.exports = app;
