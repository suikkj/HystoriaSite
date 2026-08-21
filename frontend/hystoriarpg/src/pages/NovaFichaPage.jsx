import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGetSpeciesQuery, useGetClassesQuery, useGetBackgroundsQuery } from '../redux/api/dataApi';
import { useCreateFichaMutation } from '../redux/api/fichasApi';
import styles from './NovaFicha.module.css';

// Mapeamento de imagens para classes, raças e antecedentes
const IMAGE_MAP = {
    // Classes
    Bárbaro: '/images/classes/barbaro.jpg',
    Bardo: '/images/classes/bardo.jpg',
    Bruxo: '/images/classes/bruxo.jpg',
    Clérigo: '/images/classes/clerigo.jpg',
    Druida: '/images/classes/druida.jpg',
    Feiticeiro: '/images/classes/feiticeiro.jpg',
    Guerreiro: '/images/classes/guerreiro.jpg',
    Ladino: '/images/classes/ladino.jpg',
    Mago: '/images/classes/mago.jpg',
    Monge: '/images/classes/monge.jpg',
    Paladino: '/images/classes/paladino.jpg',
    Patrulheiro: '/images/classes/patrulheiro.jpg',
    default: '/images/default-card.jpg'
};

function NovaFichaPage() {
    const navigate = useNavigate();

    const { data: species = [], isLoading: loadingSpecies } = useGetSpeciesQuery();
    const { data: classes = [], isLoading: loadingClasses } = useGetClassesQuery();
    const { data: backgrounds = [], isLoading: loadingBackgrounds } = useGetBackgroundsQuery();
    
    const [createFicha, { isLoading: isCreating }] = useCreateFichaMutation();

    const [currentStep, setCurrentStep] = useState(1);
    const [activeCard, setActiveCard] = useState(null);
    const [selections, setSelections] = useState({
        species: '',
        classe: '',
        background: '',
    });
    const [formData, setFormData] = useState({
        name: '',
        backstory: '',
    });
    const [error, setError] = useState(null);

    const handleCardToggle = (id) => {
        setActiveCard(activeCard === id ? null : id);
    };

    const handleSelect = (type, value) => {
        setSelections(prev => ({ ...prev, [type]: value }));
        setCurrentStep(prev => prev + 1);
        setActiveCard(null); // Reseta o card ativo ao avançar
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prevState => ({ ...prevState, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        
        const finalFichaData = {
            name: formData.name,
            species: selections.species,
            classes: [{ name: selections.classe, level: 1 }],
            background: selections.background,
            backstory: formData.backstory
        };

        try {
            const response = await createFicha(finalFichaData).unwrap();
            navigate(`/ficha/${response.id}`);
        } catch (err) {
            setError(err.data?.erro || 'Ocorreu um erro ao criar a ficha.');
        }
    };

    const SelectionStep = ({ title, data, type, selectedValue, nameField = 'name' }) => (
        <>
            <h1>{title}</h1>
            <div className={styles.selectionSummary}>{selectedValue || 'Faça a sua escolha'}</div>
            <div className={styles.selectionGrid}>
                {data.map((item) => {
                    const itemName = item[nameField];
                    return (
                        <div
                            key={itemName}
                            className={`${styles.card} ${activeCard === itemName ? styles.active : ''}`}
                            onClick={() => handleCardToggle(itemName)}
                        >
                            <div
                                className={styles.cardImage}
                                style={{ backgroundImage: `url(${IMAGE_MAP[itemName] || IMAGE_MAP.default})` }}
                            ></div>
                            <h3 className={styles.cardTitle}>{itemName}</h3>
                            <div className={styles.cardContent}>
                                <ul>
                                    {item.description && <li>{item.description}</li>}
                                    {item.hitDice && <li><strong>Dado de Vida:</strong> d{item.hitDice}</li>}
                                    {item.primaryAbility && <li><strong>Atributo Primário:</strong> {item.primaryAbility}</li>}
                                    {item.abilityBoosts && <li><strong>Bônus de Atributo:</strong> {JSON.stringify(item.abilityBoosts)}</li>}
                                </ul>
                                <button className={styles.btn} onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelect(type, itemName);
                                }}>
                                    Selecionar {itemName}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </>
    );

    if (loadingSpecies || loadingClasses || loadingBackgrounds) {
        return <div className={styles.novaFichaContainer}><h2>Carregando dados...</h2></div>;
    }

    return (
        <div className={styles.novaFichaContainer}>
            {/* Steps para Raça, Classe e Origem */}
            <div className={`${styles.step} ${currentStep === 1 ? styles.active : ''}`}>
                <SelectionStep title="Escolha sua Espécie" data={species} type="species" selectedValue={selections.species} />
            </div>
            <div className={`${styles.step} ${currentStep === 2 ? styles.active : ''}`}>
                <SelectionStep title="Escolha sua Classe" data={classes} type="classe" selectedValue={selections.classe} />
            </div>
            <div className={`${styles.step} ${currentStep === 3 ? styles.active : ''}`}>
                <SelectionStep title="Escolha seu Antecedente" data={backgrounds} type="background" selectedValue={selections.background} />
            </div>

            {/* Step Final do Formulário */}
            <div className={`${styles.step} ${currentStep === 4 ? styles.active : ''}`}>
                <h1>Identidade do Personagem</h1>
                <div className={styles.selectionSummary}>
                    {`${selections.species} / ${selections.classe} / ${selections.background}`}
                </div>
                <form id={styles.identidadeForm} onSubmit={handleSubmit}>
                    <div className={styles.inputbox}>
                        <input
                            type="text"
                            name="name"
                            placeholder="Nome do Personagem"
                            value={formData.name}
                            onChange={handleFormChange}
                            required
                        />
                    </div>
                    <div className={styles.inputbox}>
                        <textarea
                            name="backstory"
                            placeholder="Escreva a história do seu personagem..."
                            value={formData.backstory}
                            onChange={handleFormChange}
                        ></textarea>
                    </div>
                    {error && <p style={{ color: '#e53935', textAlign: 'center', marginBottom: '15px' }}>{error}</p>}
                    <button type="submit" className={styles.btn} disabled={isCreating}>
                        {isCreating ? 'A criar...' : 'Finalizar e Criar Ficha'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default NovaFichaPage;