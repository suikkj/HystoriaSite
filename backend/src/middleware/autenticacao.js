const { supabaseAdmin } = require('../config/supabaseClient');

const autenticarUsuario = async (req, res, next) => {
    const token = req.cookies['sb-access-token'];

    const handleAuthFailure = () => {
        res.clearCookie('sb-access-token');
        res.clearCookie('sb-refresh-token');
        
        // Se for uma rota de API, retorna um erro 401 JSON.
        if (req.originalUrl.startsWith('/api/')) {
            return res.status(401).json({ erro: 'Usuário não autenticado. Por favor, faça login.' });
        }
        
        // Para outras rotas (se houver), redireciona.
        return res.redirect('/login');
    };

    try {
        // MOCK AUTHENTICATION FOR TESTING
        // Busca o primeiro usuário no banco de dados para usar como mock
        const { data: users, error: userError } = await supabaseAdmin.from('usuarios').select('id').limit(1);
        
        if (!userError && users && users.length > 0) {
            req.userId = users[0].id;
        } else {
            // Fallback UUID (if table is empty, might cause FK errors on insert, but allows reading)
            req.userId = '00000000-0000-0000-0000-000000000000';
        }
        
        return next();
    } catch (error) {
        console.error("Erro no middleware de autenticação:", error);
        return handleAuthFailure();
    }
};

module.exports = autenticarUsuario;