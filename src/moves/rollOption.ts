/** "Com rapidez: **role +acuidade**." vira a abordagem e o atributo. Sem esse formato, o texto fica inteiro. */
export function splitRollOption(option: string): { approach: string; stat?: string } {
  const m = /^(.*?):\s*\*\*\s*\p{L}+\s+(\+\p{L}+)\s*\*\*\.?$/su.exec(option);
  return m ? { approach: m[1].trim(), stat: m[2] } : { approach: option };
}
