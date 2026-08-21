const fichaService = require('../services/fichaService');
const { supabaseAdmin } = require('../config/supabaseClient');
const { v4: uuidv4 } = require('uuid');

// =========================================================================
// FUNÇÕES DE LEITURA (GET)
// =========================================================================

const listarFichas = async (req, res) => {
    try {
        const fichas = await fichaService.obterFichasDoUsuario(req.userId);
        res.json(fichas);
    } catch (error) {
        console.error('Erro ao recuperar fichas:', error);
        res.status(500).json({ erro: 'Erro interno do servidor ao buscar fichas.' });
    }
};

const buscarFichaPorId = async (req, res) => {
    try {
        const { id } = req.params;
        const ficha = await fichaService.obterFichaPorId(id, req.userId);
        res.json(ficha);
    } catch (error) {
        console.error('Erro ao recuperar a ficha:', error);
        res.status(404).json({ erro: 'Ficha não encontrada ou você não tem permissão para vê-la.' });
    }
};

// =========================================================================
// FUNÇÕES DE CRIAÇÃO E DELEÇÃO (POST, DELETE)
// =========================================================================

const criarFicha = async (req, res) => {
    try {
        // Agora esperamos os campos no padrão D&D 2024
        // { name, species, classes: [{name, level}], background, backstory }
        const novaFicha = await fichaService.criarFicha(req.body, req.userId);
        res.status(201).json(novaFicha);
    } catch (error) {
        console.error('Erro no servidor ao criar ficha:', error);
        res.status(400).json({ success: false, erro: error.message || 'Erro ao criar a ficha.' });
    }
};

const deletarFicha = async (req, res) => {
    const { id } = req.params;
    try {
        await fichaService.deletarFicha(id, req.userId);
        res.json({ sucesso: 'Ficha deletada com sucesso!' });
    } catch (error) {
        console.error('Erro no servidor ao deletar ficha:', error);
        res.status(500).json({ erro: 'Erro interno do servidor ao deletar a ficha.' });
    }
};

// =========================================================================
// FUNÇÕES DE ATUALIZAÇÃO (UPDATE)
// =========================================================================

const atualizarInfoGeral = async (req, res) => {
    const { id } = req.params;
    const updates = req.body; // pode conter name, species, background, alignment, etc

    try {
        const fichaAtualizada = await fichaService.atualizarCampo(id, req.userId, updates);
        res.json({ mensagem: 'Informações atualizadas com sucesso!', ficha: fichaAtualizada });
    } catch (err) {
        res.status(500).json({ erro: 'Erro ao atualizar informações' });
    }
};

const atualizarAtributos = async (req, res) => {
    const { id } = req.params;
    const { abilities } = req.body;

    try {
        const fichaAtualizada = await fichaService.atualizarCampo(id, req.userId, { abilities });
        res.json({ mensagem: 'Atributos atualizados com sucesso!', ficha: fichaAtualizada });
    } catch (err) {
        res.status(500).json({ erro: 'Erro ao atualizar atributos' });
    }
};

const atualizarPericias = async (req, res) => {
    const { id } = req.params;
    const { skills, saving_throws } = req.body;

    const updates = {};
    if (skills !== undefined) updates.skills = skills;
    if (saving_throws !== undefined) updates.saving_throws = saving_throws;

    try {
        const fichaAtualizada = await fichaService.atualizarCampo(id, req.userId, updates);
        res.json({ mensagem: 'Perícias/Resistências atualizadas com sucesso!', ficha: fichaAtualizada });
    } catch (err) {
        res.status(500).json({ erro: 'Erro ao atualizar perícias.' });
    }
};

const atualizarPontos = async (req, res) => {
    const { id } = req.params;
    const { hp_current, hp_max, hp_temp, hit_dice, death_saves } = req.body;

    const updates = {};
    if (hp_current !== undefined) updates.hp_current = hp_current;
    if (hp_max !== undefined) updates.hp_max = hp_max;
    if (hp_temp !== undefined) updates.hp_temp = hp_temp;
    if (hit_dice !== undefined) updates.hit_dice = hit_dice;
    if (death_saves !== undefined) updates.death_saves = death_saves;

    try {
        const fichaAtualizada = await fichaService.atualizarCampo(id, req.userId, updates);
        res.json(fichaAtualizada);
    } catch (error) {
        res.status(500).send('Erro ao atualizar HP/Dados de Vida');
    }
};

const atualizarNivel = async (req, res) => {
    const { id } = req.params;
    const { level, classes } = req.body;
    
    const updates = {};
    if (level !== undefined) updates.level = level;
    if (classes !== undefined) updates.classes = classes;

    try {
        const fichaAtualizada = await fichaService.atualizarCampo(id, req.userId, updates);
        res.json({ mensagem: 'Nível atualizado com sucesso!', ficha: fichaAtualizada });
    } catch (error) {
        res.status(500).json({ erro: 'Erro ao atualizar nível' });
    }
};

const atualizarFoto = async (req, res) => {
    const { id } = req.params;
    const bucketName = 'fotos_personagens';
    try {
        if (!req.file) return res.status(400).json({ erro: 'Nenhum arquivo de imagem enviado.' });
        
        const filePath = `public/${req.userId}/${id}/${uuidv4()}-avatar.png`;
        const { error: uploadError } = await supabaseAdmin.storage.from(bucketName).upload(filePath, req.file.buffer, { contentType: req.file.mimetype, upsert: true });
        if (uploadError) throw uploadError;

        const { data: urlData } = supabaseAdmin.storage.from(bucketName).getPublicUrl(filePath);
        
        const fichaAtualizada = await fichaService.atualizarCampo(id, req.userId, { foto_personagem: urlData.publicUrl });
        
        res.json({ sucesso: 'Foto do personagem atualizada com sucesso!', caminho: urlData.publicUrl, ficha: fichaAtualizada });
    } catch (error) {
        console.error('Erro na foto:', error);
        res.status(500).json({ erro: 'Erro interno do servidor ao atualizar a foto.' });
    }
};

// =========================================================================
// FUNÇÕES PARA HABILIDADES E CLASSES
// =========================================================================

const adicionarHabilidade = async (req, res) => {
    const { id } = req.params;
    const { feature } = req.body;

    if (!feature || !feature.name) return res.status(400).json({ message: 'Dados da característica incompletos.' });

    try {
        const ficha = await fichaService.obterFichaPorId(id, req.userId);
        const featuresAtuais = ficha.features || [];
        featuresAtuais.push(feature);

        const fichaAtualizada = await fichaService.atualizarCampo(id, req.userId, { features: featuresAtuais });
        res.json({ message: 'Característica adicionada com sucesso!', features: fichaAtualizada.features });
    } catch (error) {
        res.status(500).json({ message: 'Erro ao salvar a característica' });
    }
};

const removerHabilidade = async (req, res) => {
    const { id } = req.params;
    const { featureName } = req.body;

    if (!featureName) return res.status(400).json({ message: 'Nome da característica não fornecido.' });

    try {
        const ficha = await fichaService.obterFichaPorId(id, req.userId);
        const featuresAtuais = ficha.features || [];
        const novasFeatures = featuresAtuais.filter(f => f.name.trim().toLowerCase() !== featureName.trim().toLowerCase());

        const fichaAtualizada = await fichaService.atualizarCampo(id, req.userId, { features: novasFeatures });
        res.json({ message: 'Característica removida com sucesso!', features: fichaAtualizada.features });
    } catch (error) {
        res.status(500).json({ message: 'Erro ao remover característica' });
    }
};

const atualizarClasses = async (req, res) => {
    const { id } = req.params;
    const { classes, is_multiclass } = req.body;

    try {
        const fichaAtualizada = await fichaService.atualizarCampo(id, req.userId, { classes, is_multiclass });
        res.json({ mensagem: 'Classes atualizadas com sucesso!', ficha: fichaAtualizada });
    } catch (error) {
        res.status(500).json({ erro: 'Erro interno ao atualizar classes' });
    }
};

module.exports = {
    listarFichas,
    buscarFichaPorId,
    criarFicha,
    deletarFicha,
    atualizarInfoGeral,
    atualizarAtributos,
    atualizarPericias,
    atualizarPontos,
    atualizarNivel,
    atualizarFoto,
    adicionarHabilidade,
    removerHabilidade,
    atualizarClasses
};