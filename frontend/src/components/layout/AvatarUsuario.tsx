import React, { useEffect, useMemo, useState } from 'react';
import { User as UserIcon } from 'lucide-react';
import { cn } from '../../utils/cn';

interface AvatarUsuarioProps {
  /** URL da foto (ex.: foto da conta Google, guardada pelo Better Auth em users.image). */
  src?: string | null;
  name?: string | null;
  /** Tamanho/estilo do círculo (ex.: "w-10 h-10"). */
  className?: string;
  /** O que mostrar quando não há foto ou a imagem falha ao carregar. */
  fallback?: 'icon' | 'initial';
}

/**
 * URLs candidatas para a foto, pensadas para funcionar também no iPhone/iOS:
 * 1. Força HTTPS — o iOS (ATS/WKWebView) bloqueia subrecursos em http://.
 * 2. Para fotos do Google (lh3.googleusercontent.com), pede a versão s160:
 *    a foto original vem em s96, o que no ecrã retina do iPhone
 *    (40px CSS × 3 de densidade = 120px) ficaria desfocada.
 * 3. Em caso de erro (ex.: 403 conforme o Referer), tenta as outras variantes.
 */
function urlsCandidatas(src: string): string[] {
  const https = src.startsWith('http://') ? `https://${src.slice('http://'.length)}` : src;
  const lista: string[] = [];

  try {
    const url = new URL(https);
    if (url.hostname.endsWith('googleusercontent.com')) {
      const base = url.pathname.replace(/=.*$/, '');
      const grande = new URL(url);
      grande.pathname = `${base}=s160-c`;
      grande.search = '';
      lista.push(grande.toString());
      lista.push(https);
      if (base !== url.pathname) {
        const semTamanho = new URL(url);
        semTamanho.pathname = base;
        semTamanho.search = '';
        lista.push(semTamanho.toString());
      }
    }
  } catch {
    // URL inválida: fica só a tentativa com a URL original.
  }

  if (lista.length === 0) lista.push(https);
  return [...new Set(lista)];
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
  const candidatas = useMemo(() => (src ? urlsCandidatas(src) : []), [src]);
  const [tentativa, setTentativa] = useState(0);

  // Se a URL mudar (outro utilizador/sessão), volta à primeira variante.
  useEffect(() => {
    setTentativa(0);
  }, [src]);

  const atual = candidatas[tentativa];

  if (atual) {
    return (
      <img
        key={atual}
        src={atual}
        alt={name ? `Foto de ${name}` : 'Foto do utilizador'}
        // As fotos do Google (lh3.googleusercontent.com) podem devolver 403
        // consoante o Referer; sem referrer o carregamento é fiável.
        // Na última tentativa, recua para o comportamento por omissão.
        referrerPolicy={tentativa === candidatas.length - 1 ? undefined : 'no-referrer'}
        decoding="async"
        draggable={false}
        onError={() => setTentativa((t) => t + 1)}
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
