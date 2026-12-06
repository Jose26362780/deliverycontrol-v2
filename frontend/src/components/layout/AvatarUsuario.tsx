import React, { useEffect, useState } from 'react';
import { User as UserIcon } from 'lucide-react';
import { cn } from '../../utils/cn';

interface AvatarUsuarioProps {
  /** URL da foto (ex.: foto da conta Google, guardada pelo Better Auth em users.image). */
  src?: string | null;
  name?: string | null;
  /** Tamanho/estilo do círculo (ex.: "w-8 h-8"). */
  className?: string;
  /** O que mostrar quando não há foto ou a imagem falha ao carregar. */
  fallback?: 'icon' | 'initial';
}

/**
 * Avatar circular do utilizador logado.
 * Mostra a foto da conta (Google) quando existe; caso contrário mantém o
 * aspeto anterior de cada sítio (ícone genérico ou inicial do nome).
 */
export const AvatarUsuario: React.FC<AvatarUsuarioProps> = ({
  src,
  name,
  className,
  fallback = 'icon',
}) => {
  const [erro, setErro] = useState(false);

  // Se a URL mudar (outro utilizador/sessão), volta a tentar carregar.
  useEffect(() => {
    setErro(false);
  }, [src]);

  if (src && !erro) {
    return (
      <img
        src={src}
        alt={name ? `Foto de ${name}` : 'Foto do utilizador'}
        // As fotos do Google (lh3.googleusercontent.com) podem devolver 403
        // consoante o Referer; sem referrer o carregamento é fiável.
        referrerPolicy="no-referrer"
        onError={() => setErro(true)}
        className={cn(
          'rounded-full object-cover shrink-0 border border-lime-400/30 bg-lime-400/20',
          className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        'rounded-full bg-lime-400/20 text-lime-400 flex items-center justify-center shrink-0 border border-lime-400/30 overflow-hidden',
        className
      )}
      aria-hidden="true"
    >
      {fallback === 'initial' ? (
        <span>{name?.charAt(0)?.toUpperCase() || 'A'}</span>
      ) : (
        <UserIcon className="w-5 h-5" />
      )}
    </div>
  );
};

export default AvatarUsuario;
