import React from 'react';
import { Link } from 'react-router-dom';
import { useGetFichasQuery, useDeleteFichaMutation } from '../redux/api/fichasApi';
import styles from './FichasPage.module.css';
import { FaTrash } from 'react-icons/fa';
import LoadingSpinner from '../components/common/LoadingSpinner';

function FichasPage() {
  const { data: fichas = [], isLoading, error } = useGetFichasQuery();
  const [deleteFicha] = useDeleteFichaMutation();

  const handleDelete = async (fichaId) => {
    if (!window.confirm('Tem a certeza de que deseja apagar esta ficha? Esta ação é irreversível.')) return;
    try {
      await deleteFicha(fichaId).unwrap();
    } catch (err) {
      alert('Erro ao apagar a ficha.');
    }
  };

  if (isLoading) return <LoadingSpinner />;
  
  if (error) return <div style={{ color: '#e53935' }}>Falha ao carregar as fichas. Por favor, tente fazer o login novamente.</div>;

  return (
    <main className={styles.main}>
      <Link to="/fichas/nova" className={styles.btnNovaFicha}>
        Criar Nova Ficha
      </Link>
      
      {fichas.length > 0 ? (
        <ul className={styles.fichasList}>
          {fichas.map(ficha => (
            <li key={ficha.id} className={styles.fichaItem}>
              <Link to={`/ficha/${ficha.id}`} className={styles.fichaLink}>
                <div className={styles.fotoContainer}>
                  <img 
                    src={ficha.foto_personagem || '/images/default-avatar.jpg'} 
                    alt={`Foto de ${ficha.name}`} 
                    className={styles.fotoPersonagem}
                  />
                </div>
                <div className={styles.cardInfo}>
                  <h3 className={styles.nomePersonagem}>{ficha.name}</h3>
                  <span className={styles.classePersonagem}>
                    {ficha.classes && ficha.classes.length > 0 ? ficha.classes[0].name : 'Classe Desconhecida'} - Nível {ficha.level}
                  </span>
                </div>
              </Link>
              <button 
                className={styles.deleteIcon} 
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleDelete(ficha.id);
                }}
                title="Apagar Ficha"
              >
                <FaTrash />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.nenhumaFicha}>
          <p>Nenhuma ficha encontrada. Que tal criar a sua primeira aventura?</p>
        </div>
      )}
    </main>
  );
}

export default FichasPage;