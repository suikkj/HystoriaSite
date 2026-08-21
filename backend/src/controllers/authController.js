const { supabase, supabaseAdmin } = require('../config/supabaseClient');

exports.login = async (req, res, next) => {
  const { email, senha, lembrar } = req.body;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    });

    if (error) throw error;

    if (data.session) {
      const umAnoEmSegundos = 31536000;
      const maxAge = lembrar ? umAnoEmSegundos * 1000 : data.session.expires_in * 1000;

      res.cookie('sb-access-token', data.session.access_token, { 
        httpOnly: true, 
        secure: process.env.NODE_ENV === 'production', 
        sameSite: 'Strict', 
        maxAge 
      });
      res.cookie('sb-refresh-token', data.session.refresh_token, { 
        httpOnly: true, 
        secure: process.env.NODE_ENV === 'production', 
        sameSite: 'Strict', 
        ...(lembrar && { maxAge: umAnoEmSegundos * 1000 }) 
      });
    }
    res.json({ mensagem: 'Login realizado com sucesso!' });
  } catch (error) {
    console.error('Erro ao fazer login:', error);
    res.status(401).json({ erro: 'Email ou senha incorretos.' });
  }
};

exports.registrar = async (req, res, next) => {
  const { username, email, senha, confirmaSenha } = req.body;
  if (senha !== confirmaSenha) return res.status(400).json({ erro: 'As senhas não coincidem' });
  
  try {
    const { data: existingUser } = await supabase.from('usuarios').select('username').eq('username', username).single();
    if (existingUser) return res.status(409).json({ erro: 'Este nome de usuário já está em uso.' });

    const { data: existingEmail } = await supabase.from('usuarios').select('email').eq('email', email).single();
    if (existingEmail) return res.status(409).json({ erro: 'Este email já está em uso.' });

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({ 
      email, 
      password: senha, 
      email_confirm: true, // We auto-confirm for now as per old logic (the old code updated to true immediately)
      user_metadata: { username } 
    });
    
    if (authError) throw authError;

    res.json({ mensagem: 'Usuário registrado com sucesso!' });
  } catch (error) {
    console.error('Erro ao registrar usuário:', error);
    if (error.code === 'weak_password') return res.status(422).json({ erro: 'A senha é muito fraca.' });
    if (error.code === '23505' || (error.message && error.message.includes('username'))) return res.status(409).json({ erro: 'Este nome de usuário já está em uso.' });
    if (error.code === 'email_exists' || (error.message && error.message.toLowerCase().includes('already been registered'))) return res.status(409).json({ erro: 'Este email já está em uso.' });
    
    // Supabase trigger errors often come through as unexpected_failure if the trigger violates constraints (e.g., duplicate email in public.usuarios but not auth.users)
    if (error.code === 'unexpected_failure') return res.status(500).json({ erro: 'Falha no banco de dados. Tente usar outro email ou username.' });

    res.status(500).json({ erro: 'Erro interno do servidor' });
  }
};

exports.logout = (req, res, next) => {
  res.clearCookie('sb-access-token');
  res.clearCookie('sb-refresh-token');
  res.json({ mensagem: 'Logout realizado com sucesso!' });
};

exports.recuperarSenha = async (req, res, next) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ erro: 'O email é obrigatório.' });
  const redirectUrl = `${req.protocol}://${req.get('host')}/resetar-senha`;
  try {
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl });
    res.json({ mensagem: 'Se uma conta com este email existir, um link de recuperação foi enviado.' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro interno do servidor.' });
  }
};
