import { betterAuthClient } from './better-auth.client';
import { User } from '../../../types';
import { LoginFormValues, RegisterFormValues } from '../schemas/auth.schema';

function toAppUser(user: {
  id: string;
  name: string;
  email?: string;
  image?: string | null;
  createdAt: Date | string;
}): User {
  if (!user.email) {
    throw new Error('A sessão Better Auth não possui e-mail');
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    // Foto da conta Google (users.image, populado pelo Better Auth no login social).
    image: user.image ?? null,
    createdAt: new Date(user.createdAt).toISOString(),
  };
}

export class AuthService {
  public static async login(data: LoginFormValues): Promise<User> {
    const result = await betterAuthClient.signIn.email({
      email: data.email,
      password: data.password,
    });

    if (result.error || !result.data?.user) {
      throw new Error(result.error?.message || 'Não foi possível iniciar a sessão');
    }

    return toAppUser(result.data.user);
  }

  public static async register(data: RegisterFormValues): Promise<User> {
    const result = await betterAuthClient.signUp.email({
      name: data.name,
      email: data.email,
      password: data.password,
    });

    if (result.error || !result.data?.user) {
      throw new Error(result.error?.message || 'Não foi possível criar a conta');
    }

    return toAppUser(result.data.user);
  }

  public static async loginWithGoogle(): Promise<void> {
    const result = await betterAuthClient.signIn.social({
      provider: 'google',
      callbackURL: `${window.location.origin}/dashboard`,
    });

    if (result.error) {
      throw new Error(result.error.message || 'Não foi possível autenticar com Google');
    }

    // better-auth pode retornar a URL em vez de redirecionar sozinho.
    const url = (result.data as { url?: string } | null)?.url;
    if (url) {
      window.location.href = url;
    }
    // Se redirecionou sozinho, a página recarrega e o initialize() busca a sessão.
  }

  public static async getSession(): Promise<User | null> {
    // Timeout + retry: no iOS/Safari (e com o Render a acordar do free tier)
    // um único fetch pode pendurar e deixar a app presa em
    // "Carregando DeliveryControl..." para sempre. Cada tentativa tem limite;
    // sem sessão (null) não repete — só erros/timeouts voltam a tentar.
    const TIMEOUT_MS = 20_000;
    let ultimoErro: unknown = null;

    for (let tentativa = 0; tentativa < 3; tentativa++) {
      let result;
      try {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const limite = new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Tempo limite ao recuperar a sessão')), TIMEOUT_MS);
        });
        try {
          result = await Promise.race([betterAuthClient.getSession({ query: {} }), limite]);
        } finally {
          clearTimeout(timer);
        }
      } catch (err) {
        ultimoErro = err;
        if (tentativa < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1_500 * (tentativa + 1)));
        }
        continue;
      }

      if (result.error) {
        ultimoErro = new Error(result.error.message || 'Não foi possível recuperar a sessão');
        if (tentativa < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1_500 * (tentativa + 1)));
        }
        continue;
      }

      return result.data?.user ? toAppUser(result.data.user) : null;
    }

    throw ultimoErro instanceof Error
      ? ultimoErro
      : new Error('Não foi possível recuperar a sessão');
  }

  public static async logout(): Promise<void> {
    const result = await betterAuthClient.signOut({});

    if (result.error) {
      throw new Error(result.error.message || 'Não foi possível encerrar a sessão');
    }
  }
}
