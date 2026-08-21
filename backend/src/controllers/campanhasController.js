const { supabaseAdmin } = require('../config/supabaseClient');
const { v4: uuidv4 } = require('uuid');

exports.listarCampanhas = async (req, res, next) => {
  try {
    const { data: campanhas, error } = await supabaseAdmin
      .from('campanhas')
      .select('*')
      .eq('mestre_id', req.userId);
    if (error) throw error;
    res.json(campanhas || []);
  } catch (error) {
    console.error('Erro ao listar campanhas:', error);
    res.status(500).json({ erro: "Erro ao buscar campanhas" });
  }
};

exports.criarCampanha = async (req, res, next) => {
  try {
    const { nome, descricao, sistema } = req.body;
    let imageUrl = null;

    if (!nome) {
      return res.status(400).json({ erro: "O nome da campanha é obrigatório." });
    }

    if (req.file) {
      const bucketName = 'imagens_campanhas';
      const fileId = uuidv4();
      const filePath = `public/${req.userId}/${fileId}-${req.file.originalname}`;
      
      const { error: uploadError } = await supabaseAdmin.storage
        .from(bucketName)
        .upload(filePath, req.file.buffer, { contentType: req.file.mimetype, upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabaseAdmin.storage.from(bucketName).getPublicUrl(filePath);
      imageUrl = urlData.publicUrl;
    }

    const { data, error } = await supabaseAdmin
      .from('campanhas')
      .insert([
        {
          mestre_id: req.userId,
          nome,
          descricao: descricao || '',
          sistema: sistema || 'D&D 5e (2024)',
          imagem: imageUrl
        }
      ])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    console.error('Erro ao criar campanha:', error);
    res.status(500).json({ erro: 'Erro interno ao criar campanha.' });
  }
};

exports.buscarCampanhaPorId = async (req, res, next) => {
  try {
    const { uuid } = req.params;
    const { data, error } = await supabaseAdmin
      .from('campanhas')
      .select('*')
      .eq('id', uuid)
      .eq('mestre_id', req.userId)
      .single();

    if (error) {
      return res.status(404).json({ erro: "Campanha não encontrada ou sem permissão." });
    }
    
    res.json(data);
  } catch (error) {
    console.error('Erro ao buscar campanha:', error);
    res.status(500).json({ erro: 'Erro ao buscar campanha.' });
  }
};
