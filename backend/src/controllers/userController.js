const { supabaseAdmin } = require('../config/supabaseClient');

exports.getAtual = async (req, res, next) => {
  try {
    const { data: user, error } = await supabaseAdmin
      .from('usuarios')
      .select('username, email, foto_perfil')
      .eq('id', req.userId)
      .single();

    if (error || !user) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    
    const fotoUrl = user.foto_perfil || '/images/default-avatar.jpg';
    res.json({ username: user.username, email: user.email, foto_perfil_url: fotoUrl });
  } catch (error) {
    console.error('Erro ao buscar usuário atual:', error);
    res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
};

exports.atualizarUsername = async (req, res, next) => {
  // TODO: Lógica para atualizar username
  res.status(501).json({ message: 'Not implemented yet' });
};

exports.atualizarEmail = async (req, res, next) => {
  // TODO: Lógica para atualizar email
  res.status(501).json({ message: 'Not implemented yet' });
};

exports.atualizarSenha = async (req, res, next) => {
  // TODO: Lógica para atualizar senha
  res.status(501).json({ message: 'Not implemented yet' });
};

exports.atualizarFotoPerfil = async (req, res, next) => {
  // TODO: Lógica para atualizar foto de perfil
  res.status(501).json({ message: 'Not implemented yet' });
};
