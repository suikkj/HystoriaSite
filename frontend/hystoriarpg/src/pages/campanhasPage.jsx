import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetCampanhasQuery, useCreateCampanhaMutation } from '../redux/api/campanhasApi';
import styles from './CampanhasPage.module.css';
import { FaPlus, FaTimes } from 'react-icons/fa';
import LoadingSpinner from '../components/common/LoadingSpinner';

const ModalNovaCampanha = ({ onClose }) => {
    const [nome, setNome] = useState('');
    const [imagem, setImagem] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    
    const [createCampanha, { isLoading }] = useCreateCampanhaMutation();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        const formData = new FormData();
        formData.append('nome', nome);
        if (imagem) {
            formData.append('imagem', imagem);
        }

        try {
            await createCampanha(formData).unwrap();
            onClose();
        } catch (err) {
            setErrorMsg(err.data?.erro || 'Erro ao criar campanha.');
        }
    };
    
    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
                <div className={styles.modalHeader}>
                    <h2>Criar Nova Aventura</h2>
                    <button className={styles.closeBtn} onClick={onClose}><FaTimes /></button>
                </div>
                <form id="formNovaCampanha" onSubmit={handleSubmit} className={styles.campaignForm}>
                    {errorMsg && <p className={styles.errorMessage}>{errorMsg}</p>}
                    <div className={styles.formGroup}>
                        <label htmlFor="nomeCampanha">Nome da Campanha</label>
                        <input 
                            type="text" 
                            id="nomeCampanha" 
                            value={nome} 
                            onChange={(e) => setNome(e.target.value)} 
                            placeholder="Ex: A Mina Perdida de Phandelver"
                            required 
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="imagemCampanha">Imagem de Capa (Opcional)</label>
                        <input 
                            type="file" 
                            id="imagemCampanha" 
                            onChange={(e) => setImagem(e.target.files[0])} 
                            accept="image/*" 
                        />
                    </div>
                    <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                        {isLoading ? 'Forjando...' : 'Criar Campanha'}
                    </button>
                </form>
            </div>
        </div>
    );
};

function CampanhasPage() {
    const { data: campanhas = [], isLoading, error } = useGetCampanhasQuery();
    const [showModal, setShowModal] = useState(false);

    if (isLoading) {
        return <LoadingSpinner/>;
    }

    if (error) {
        return <div className={styles.errorMessage}>Erro ao carregar campanhas. Tente novamente.</div>;
    }

    return (
        <main className={styles.campaignsMain}>
            <div className={styles.mainHeader}>
                <h1>Grimório de Campanhas</h1>
                <button className={styles.newCampaignBtn} onClick={() => setShowModal(true)}>
                    <FaPlus /> Nova Campanha
                </button>
            </div>

            <div className={styles.campanhasList}>
                {campanhas.length > 0 ? (
                    campanhas.map(campanha => (
                        <div key={campanha.uuid} className={styles.campanhaCard}>
                            <Link to={`/campanha/${campanha.uuid}`} className={styles.campanhaLink}>
                                <div className={styles.campanhaImageContainer}>
                                    <img 
                                      src={campanha.imagem_capa || '/images/default-campaign.jpg'} 
                                      alt={`Capa da campanha ${campanha.nome}`} 
                                    />
                                    <div className={styles.campanhaOverlay}>
                                        <h3 className={styles.campanhaNome}>{campanha.nome}</h3>
                                        <span className={styles.campanhaInfo}>Mestre da Masmorra</span>
                                    </div>
                                </div>
                            </Link>
                        </div>
                    ))
                ) : (
                    <div className={styles.nenhumaCampanha}>
                        <p>Os salões estão vazios. Reúna sua guilda e inicie uma nova aventura!</p>
                    </div>
                )}
            </div>

            {showModal && <ModalNovaCampanha onClose={() => setShowModal(false)} />}
        </main>
    );
}

export default CampanhasPage;