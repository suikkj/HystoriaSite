const multer = require('multer');

const errorHandler = (err, req, res, next) => {
  // Trata erros do Multer
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ erro: 'Arquivo muito grande. O limite é de 5MB.' });
    }
    return res.status(400).json({ erro: err.message });
  }

  // Erros do Supabase
  if (err.code === 'PGRST116') { // Exemplo: Not found
    return res.status(404).json({ erro: 'Recurso não encontrado.' });
  }

  // Custom AppError
  if (err.statusCode) {
    return res.status(err.statusCode).json({ erro: err.message });
  }

  console.error('[Error Handler]', err);
  res.status(500).json({ erro: 'Ocorreu um erro interno no servidor.' });
};

module.exports = errorHandler;
