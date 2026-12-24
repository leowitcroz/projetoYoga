import { registerDecorator, type ValidationOptions } from 'class-validator';

/**
 * Verbos que a seção 9 do plano proíbe em texto de conteúdo.
 *
 * Não é purismo: o app fala de yoga e de Ayurveda, e dizer que uma receita
 * "melhora a digestão" ou que uma prática "previne" alguma coisa é afirmação
 * clínica. Quem escreve a ficha no painel não está pensando nisso — por isso
 * a recusa vem da API, e não de um aviso na tela que dá para ignorar.
 */
export const VERBOS_PROIBIDOS = [
  'reduz',
  'melhora',
  'cura',
  'elimina',
  'garante',
  'previne',
  'trata',
  'fortalece',
  'desintoxica',
];

const REGRA = new RegExp(`\\b(${VERBOS_PROIBIDOS.join('|')})\\w*\\b`, 'i');

/** O verbo encontrado, ou `null` quando o texto está limpo. */
export function acharPromessa(texto: unknown): string | null {
  if (typeof texto !== 'string') return null;
  const achado = REGRA.exec(texto);
  return achado ? achado[0] : null;
}

/**
 * Recusa texto que promete resultado de saúde (seção 9).
 *
 * Aceita texto, lista de textos e ausência — campo opcional vazio passa, e
 * quem valida o formato é o `@IsString()` ao lado.
 */
export function SemPromessaDeSaude(opcoes?: ValidationOptions) {
  return function (alvo: object, propriedade: string) {
    registerDecorator({
      name: 'semPromessaDeSaude',
      target: alvo.constructor,
      propertyName: propriedade,
      options: opcoes,
      validator: {
        validate(valor: unknown) {
          const textos = Array.isArray(valor) ? valor : [valor];
          return textos.every((texto) => acharPromessa(texto) === null);
        },
        defaultMessage(argumentos) {
          const textos = Array.isArray(argumentos?.value) ? argumentos.value : [argumentos?.value];
          const achado = textos.map(acharPromessa).find((verbo) => verbo !== null);
          return `${argumentos?.property}: "${achado}" afirma resultado. Descreva o que a tradição associa, sem prometer efeito (seção 9 do plano)`;
        },
      },
    });
  };
}
