import { escapeHtml } from '../snow.js';
import { SFX } from '../audio.js';

export const GAME_INSTRUCTIONS = {
  verbolab: {
    icon: '⚡',
    en: {
      title: 'VerboLab · Polar Sprint',
      goal: 'Master irregular verbs under time pressure before the polar clock hits zero.',
      stepsLive: [
        'Choose your mode before starting: 4-Option Speed Quiz (Kahoot-style) or Type 2 Random Forms (Infinitive, Past Simple, Past Participle, -ING, or Spanish meaning).',
        'Each round shows one cue on the board and on every student’s phone — tap the UK speaker button (🔊) on the board anytime to hear the pronunciation.',
        'Submit your answer on your phone before the 15s (or 22s typing) timer expires; faster answers earn more points.',
        'When the teacher reveals the answer, check vote counts on the board and your streak; top scorers unlock a Gift Steal mystery box every few rounds!'
      ],
      stepsTurn: [
        'Choose your mode before starting: 4-Option Speed Quiz or Type 2 Random Forms (Infinitive, Past Simple, Past Participle, -ING, or Spanish meaning).',
        'Teams or students take turns at the whiteboard. Tap the UK speaker button (🔊) anytime to hear the English pronunciation.',
        'Select the right option or type both missing verb forms before time runs out to score points for the active team.',
        'Streaks boost points, and winning rounds can trigger a bonus Gift Steal mystery box!'
      ],
      scoring: 'Speed Choice: up to +220 pts (+streak bonus) | Type 2 Forms: +150 pts (+streak bonus) | Gift Steal every 4th round.',
      tip: 'In Type 2 mode, omit "to" (e.g. write "wrote", not "to write"). Slash/comma alternatives are accepted automatically.'
    },
    es: {
      title: 'VerboLab · Sprint Polar',
      goal: 'Domina los verbos irregulares contrarreloj antes de que se agote el tiempo polar.',
      stepsLive: [
        'Elige el modo antes de empezar: Test rápido de 4 opciones (tipo Kahoot) o Escribir 2 formas aleatorias (Infinitivo, Pasado Simple, Participio, -ING o significado en español).',
        'En cada ronda aparece una pista en la pizarra y en el móvil de cada alumno; pulsa el botón de audio británico (🔊) en la pizarra cuando quieras escuchar la pronunciación.',
        'Envía tu respuesta desde el móvil antes de que termine el tiempo (15 s en test o 22 s escribiendo); cuanto más rápido aciertes, más puntos ganas.',
        'Al revelar la solución, revisa los votos y tu racha: los mejores jugadores abrirán una caja sorpresa de Robo de Regalos cada pocas rondas.'
      ],
      stepsTurn: [
        'Elige el modo antes de empezar: Test rápido de 4 opciones o Escribir 2 formas aleatorias (Infinitivo, Pasado Simple, Participio, -ING o español).',
        'Los equipos o alumnos salen por turnos a la pizarra. Pulsa el altavoz (🔊) en cualquier momento para escuchar la pronunciación británica.',
        'Elige la respuesta correcta o escribe las dos formas verbales que faltan antes de que acabe el tiempo para sumar puntos.',
        'Las rachas multiplican la puntuación y algunas rondas activan una caja sorpresa de Robo de Regalos.'
      ],
      scoring: 'Test rápido: hasta +220 pts (+ racha) | Escribir 2 formas: +150 pts (+ racha) | Robo de Regalos cada 4 rondas.',
      tip: 'Al escribir formas verbales no hace falta poner "to" (escribe "wrote", no "to write"). Se aceptan variantes separadas por barra o coma.'
    }
  },

  pasapalabra: {
    icon: '🔤',
    en: {
      title: 'Pasapalabra · Polar Rosco',
      goal: 'Complete all 26 letters of the A–Z English Christmas Rosco by guessing vocabulary from definitions.',
      stepsLive: [
        'Optional Warm-Up: choose "Five Clues (La Pista)" to earn +200 bonus points before the wheel begins, or jump straight to the Rosco A–Z.',
        'In Mass Rosco, every student types the English word on their phone for the active letter. In Buzzer Rosco, tap the buzzer fastest to answer aloud for the teacher to mark.',
        'Use "Pasapalabra" to skip a tricky letter (turns gold) and come back to it on the second pass.',
        'Click any pending or gold letter directly on the Rosco wheel to jump to it; the correct answer is revealed after each letter.'
      ],
      stepsTurn: [
        'Optional Warm-Up: start with "Five Clues (La Pista)" where teams listen to clues 1–5 and earn +200 pts for guessing a festive word or song.',
        'Teams take turns around the 26-letter wheel. Read whether the answer Starts with or Contains the highlighted letter and check the Spanish hint if shown.',
        'Press Correct (+120 pts) to keep the turn, Wrong (-20 pts) to mark red and pass turn, or Pasapalabra to turn the letter gold for later.',
        'Click any blue or gold circle on the Rosco wheel to jump straight to that letter.'
      ],
      scoring: 'La Pista Warm-Up: +200 pts | Correct letter: +120 pts | Wrong letter: -20 pts | Pasapalabra: 0 pts (saved for later).',
      tip: 'Pay attention to "Starts with X" vs "Contains X", and don’t worry about articles (a/an/the) or "to".'
    },
    es: {
      title: 'Pasapalabra · Rosco Polar',
      goal: 'Completa las 26 letras del Rosco navideño en inglés (A–Z) adivinando el vocabulario a partir de las definiciones.',
      stepsLive: [
        'Calentamiento opcional: elige "Cinco Pistas (La Pista)" para ganar +200 pts extra antes del rosco, o ve directo al Rosco A–Z.',
        'En Rosco Masivo, toda la clase escribe la palabra en su móvil. En Rosco con Pulsador, el más rápido pulsa primero y responde en voz alta para que el profesor evalúe.',
        'Usa "Pasapalabra" para dejar una letra difícil en amarillo y volver a ella en la siguiente vuelta.',
        'Puedes pulsar directamente cualquier letra azul o amarilla del Rosco para saltar a ella; tras cada letra se muestra la respuesta correcta.'
      ],
      stepsTurn: [
        'Calentamiento opcional: empieza con "Cinco Pistas (La Pista)" para escuchar de 1 a 5 pistas y sumar +200 pts por equipo.',
        'Los equipos responden por turnos alrededor de las 26 letras. Fíjate si empieza por ("Starts with") o contiene ("Contains") la letra destacada.',
        'Pulsa Acierto (+120 pts) para mantener el turno, Fallo (-20 pts) para marcar en rojo y pasar turno, o Pasapalabra para dejarla en amarillo.',
        'Haz clic en cualquier letra azul o amarilla del rosco para ir directamente a esa definición.'
      ],
      scoring: 'Calentamiento La Pista: +200 pts | Acierto: +120 pts | Fallo: -20 pts | Pasapalabra: 0 pts (se guarda para luego).',
      tip: 'Fíjate bien si la pista dice "Starts with" (empieza por) o "Contains" (contiene); no hace falta escribir artículos ni "to".'
    }
  },

  hiddenword: {
    icon: '🤫',
    en: {
      title: 'Hidden Word · Secret Elf',
      goal: 'Slip your secret English word naturally into a spontaneous speech without classmates spotting it.',
      stepsLive: [
        'The board selects one Speaker and a conversation topic, while sending the Secret Word PRIVATELY only to the Speaker’s phone.',
        'Press Start Timer when the Speaker is ready. The Speaker talks in English about the topic and tries to hide the secret word smoothly inside their speech.',
        'Classmates listen carefully and tap the word they suspect on their phone’s Suspect Radar before voting closes.',
        'When time is up, reveal the word and pick the outcome: Undetected & Embedded (+200 Speaker, +90 Radar detectives), Embedded but Spotted (+100 Speaker), or Forgot.'
      ],
      stepsTurn: [
        'Keep the Privacy Shield closed while the class sees only the Speaker’s name and conversation topic.',
        'The Speaker steps up, taps Peek Secret Word (and can Re-roll if needed), closes the shield, and presses Start Speaking.',
        'The Speaker speaks in English for the chosen duration, trying to sneak the secret word naturally into the talk while classmates listen for clues.',
        'After the timer (use Pause/Resume anytime), reveal the word and award points based on whether the class spotted it or got fooled!'
      ],
      scoring: 'Speaker undetected & embedded: +200 pts | Embedded (spotted by class): +100 pts | Radar detectives (Live): +90 pts each.',
      tip: 'Best strategy: surround the secret word with natural examples and keep speaking smoothly so you don’t pause right before saying it!'
    },
    es: {
      title: 'Hidden Word · Elfo Secreto',
      goal: 'Introduce tu palabra secreta en inglés con total naturalidad en un discurso sin que la clase te descubra.',
      stepsLive: [
        'La pizarra elige un Orador y un tema de conversación, y envía la Palabra Secreta EN PRIVADO solo al móvil del Orador.',
        'Pulsa Iniciar reloj cuando el Orador esté listo. Debe hablar en inglés sobre el tema colando la palabra secreta de forma natural.',
        'El resto de la clase escucha con atención y vota en el Radar de Sospechosos de su móvil qué palabra cree que ha escondido.',
        'Al terminar, revela la palabra y elige el resultado: Colada sin ser pillada (+200 Orador, +90 por acierto en el radar), Colada pero pillada (+100 Orador) u Olvidada.'
      ],
      stepsTurn: [
        'Mantén el Escudo de Privacidad cerrado mientras la clase ve únicamente el nombre del Orador y el tema.',
        'El Orador se acerca, pulsa Ver Palabra Secreta (puede cambiarla si quiere), vuelve a ocultar el escudo y pulsa Empezar.',
        'Habla en inglés durante el tiempo elegido intentando camuflar la palabra secreta mientras los compañeros escuchan atentos.',
        'Al acabar el tiempo (puedes Pausar cuando quieras), revela la palabra y reparte puntos según si lograron descubrirla o no.'
      ],
      scoring: 'Colada sin ser descubierta: +200 pts | Colada pero descubierta: +100 pts | Detectives en el Radar (Móviles): +90 pts cada acierto.',
      tip: 'Truco: no cambies el tono ni hagas una pausa antes de decir tu palabra secreta; mézclala con frases y ejemplos cotidianos.'
    }
  },

  hotseat: {
    icon: '🔥',
    en: {
      title: 'Hot Seat · Taboo Blizzard',
      goal: 'Get the player in the Hot Seat to guess as many English words as possible without saying any forbidden Taboo clues.',
      stepsLive: [
        'One student sits facing away from the board (their phone automatically hides the word!). Every other student sees the secret word and forbidden Taboo words on their phones.',
        'Press Start Round to begin the countdown. Classmates describe the word in English — NO gestures, NO translations, and NO Taboo words!',
        'On the board, tap Correct (+100) whenever the guesser nails it, Skip to swap cards, or Taboo Buzz (-50) if someone slips a forbidden word (phones also have a Buzz button).',
        'Keep rotating the Hot Seat player each round to compare scores.'
      ],
      stepsTurn: [
        'One teammate sits in the Hot Seat facing away from the whiteboard so only their teammates can see the big target word and red Taboo words.',
        'Press Start Round when everyone is in place — the clock waits until you press Start!',
        'Teammates describe the English word clearly without using translations or any forbidden words on screen.',
        'Score quickly on the board or use keyboard shortcuts: Space = Correct (+100), Right Arrow (→) = Skip, P = Pause.'
      ],
      scoring: 'Each guessed word: +100 pts | Taboo penalty: -50 pts | Board shortcuts: Space (Correct), → (Skip), P (Pause).',
      tip: 'Describe what the word is used for, its opposite, or a typical situation — never use words from the same word family!'
    },
    es: {
      title: 'Hot Seat · Ventisca Tabú',
      goal: 'Logra que la persona en la Silla Caliente adivine el máximo de palabras en inglés sin decir las palabras prohibidas (Tabú).',
      stepsLive: [
        'Un alumno se sienta de espaldas a la pizarra (su móvil oculta la palabra automáticamente). El resto ve en sus móviles la palabra objetivo y las palabras Tabú prohibidas.',
        'Pulsa Iniciar Ronda para activar la cuenta atrás. Los compañeros describen la palabra en inglés: sin mímica, sin traducir y sin decir las palabras Tabú.',
        'En la pizarra pulsa Correcto (+100) al acertar, Pasar para cambiar de tarjeta o Tabú (-50) si alguien dice una palabra prohibida (hay avisador en los móviles).',
        'Cambia de jugador en la Silla Caliente en cada ronda.'
      ],
      stepsTurn: [
        'Un miembro del equipo se sienta de espaldas a la pizarra para que solo sus compañeros vean la palabra gigante y las palabras Tabú en rojo.',
        'Pulsa Iniciar Ronda cuando estéis colocados: ¡el reloj no corre hasta que pulses Empezar!',
        'El equipo describe la palabra en inglés sin traducir ni usar ninguna palabra prohibida de la pantalla.',
        'Puntúa rápido o usa el teclado: Espacio = Acierto (+100), Flecha derecha (→) = Pasar, P = Pausar.'
      ],
      scoring: 'Cada acierto: +100 pts | Penalización Tabú: -50 pts | Teclado: Espacio (Acierto), → (Pasar), P (Pausa).',
      tip: 'Explica para qué sirve, su antónimo o pon un ejemplo en una frase — ¡nunca digas palabras de la misma familia!'
    }
  },

  verbwheel: {
    icon: '🎡',
    en: {
      title: 'Polar Roulette',
      goal: 'Spin the 12-slice Christmas wheel and conquer whichever verb or vocabulary challenge the pointer lands on.',
      stepsLive: [
        'Pick the wheel deck before opening: Irregular Verbs or Unit + Christmas Vocabulary.',
        'Click Spin Polar Wheel on the board. While the wheel spins, phones stay locked in anticipation.',
        'As soon as it lands, all students race to pick the correct Past/Participle pair or vocabulary match on their phones within 16 seconds!',
        'Check the revealed answer and live leaderboard; every 3rd spin can trigger a surprise Gift Steal round.'
      ],
      stepsTurn: [
        'Pick the wheel deck before opening: Irregular Verbs or Unit + Christmas Vocabulary.',
        'Check the active Team pill at the top, then click Spin Polar Wheel to launch a 12-slice spin.',
        'When the wheel stops, the active team solves the landed Irregular Verb (Past & Past Participle) or Vocabulary challenge before the 16s timer ends.',
        'Award +150 pts for a correct answer or advance turn on miss; Gift Steal bonuses unlock as spins pile up!'
      ],
      scoring: 'Correct wheel challenge: +150 pts (+speed bonus in Live Mobile) | Gift Steal surprise every 3rd spin.',
      tip: 'In Irregular Verbs mode, watch closely for Past vs Past Participle order — decoy slices swap the two forms!'
    },
    es: {
      title: 'Ruleta Polar',
      goal: 'Haz girar la ruleta navideña de 12 gajos y resuelve el reto de verbo o vocabulario donde caiga el puntero.',
      stepsLive: [
        'Elige el contenido antes de abrir la ruleta: Verbos Irregulares o Vocabulario de Unidad + Navidad.',
        'Pulsa Girar Ruleta Polar en la pizarra mientras toda la clase espera expectante.',
        'En cuanto se detenga, todos los alumnos compiten en su móvil para elegir la pareja de Pasado/Participio o el significado correcto en 16 segundos.',
        'Revisa la solución y la clasificación; cada 3 tiradas puede saltar un Robo de Regalos sorpresa.'
      ],
      stepsTurn: [
        'Elige el contenido antes de abrir la ruleta: Verbos Irregulares o Vocabulario de Unidad + Navidad.',
        'Comprueba qué equipo tiene el turno arriba y pulsa Girar Ruleta Polar.',
        'Cuando pare el puntero, el equipo activo resuelve en la pizarra el verbo (Pasado y Participio) o el término de vocabulario antes de 16 s.',
        'Suma +150 pts si acierta o pasa turno si falla; las cajas sorpresa de Robo de Regalos aparecen cada pocas tiradas.'
      ],
      scoring: 'Acierto en la ruleta: +150 pts (+ bonus de velocidad en Móviles) | Robo de Regalos sorpresa cada 3 tiradas.',
      tip: 'En Verbos Irregulares fíjate bien en el orden Pasado / Participio: algunas opciones trampa los intercambian.'
    }
  },

  showdown: {
    icon: '❄️',
    en: {
      title: 'Christmas Showdown',
      goal: 'Beat the class in a high-speed 4-choice grammar, idioms, and festive trivia battle.',
      stepsLive: [
        'Select your Arena Pack (Polar Grand Mix, Christmas Culture & Idioms, Passed Tenses, Phrasal Verbs, False Friends, Error Hunter, or Collocations) and question count.',
        'Each question gives all students 18 seconds to lock in their answer on their phones — speed determines your bonus points!',
        'Watch for special formats: Error Hunter highlights [words] to spot mistakes, and Rephrasing uses an arrow (→) to complete the second sentence.',
        'After reveal, read the pedagogical explanation and watch out for Gift Steal boxes after streak rounds.'
      ],
      stepsTurn: [
        'Select your Arena Pack (Polar Grand Mix, Christmas Culture & Idioms, Passed Tenses, Phrasal Verbs, False Friends, Error Hunter, or Collocations) and question count.',
        'Teams take turns answering 4-option challenges on the classroom board within 18 seconds.',
        'In Error Hunter, inspect the [highlighted] parts of the sentence; in Rephrasing, match the meaning after the → arrow.',
        'Correct answers award +150 pts and unlock the pedagogical explanation plus periodic Gift Steal boxes!'
      ],
      scoring: 'Live Mobile: up to +220 pts per question (faster = more points) | Turn-Based: +150 pts | Gift Steal every 4th question.',
      tip: 'Read the full sentence before tapping — False Friends and Error Hunter questions often hide subtle traps!'
    },
    es: {
      title: 'Christmas Showdown',
      goal: 'Supera a la clase en un duelo rápido de 4 opciones sobre gramática, expresiones y cultura navideña.',
      stepsLive: [
        'Elige el paquete de preguntas (Gran Mix Polar, Cultura e Idioms de Navidad, Tiempos Pasados, Phrasal Verbs, Falsos Amigos, Cazador de Errores o Collocations) y la cantidad.',
        'En cada pregunta tenéis 18 segundos para responder desde el móvil: cuanto antes pulses, más puntos extra consigues.',
        'Atento a los formatos especiales: Cazador de Errores resalta [palabras] para detectar fallos, y Rephrasing usa una flecha (→) para completar la segunda frase.',
        'Al revelar, leed la explicación gramatical y aprovechad las cajas de Robo de Regalos.'
      ],
      stepsTurn: [
        'Elige el paquete temático y el número de preguntas antes de lanzar el duelo.',
        'Los equipos responden por turnos en la pizarra eligiendo una de las 4 opciones antes de que pasen 18 segundos.',
        'En Cazador de Errores revisa los fragmentos [resaltados]; en Rephrasing conserva el mismo sentido tras la flecha →.',
        'Cada acierto suma +150 pts y muestra la explicación didáctica, además de activar Robo de Regalos periódicamente.'
      ],
      scoring: 'Modo Móviles: hasta +220 pts por pregunta (según velocidad) | Por Turnos: +150 pts | Robo de Regalos cada 4 preguntas.',
      tip: 'Lee la frase completa antes de pulsar: los Falsos Amigos y Cazador de Errores suelen esconder trampas sutiles.'
    }
  },

  grinch: {
    icon: '😈',
    en: {
      title: 'The Grinch · Co-op Boss Battle',
      goal: 'Unite the entire class as one team to charge the Polar Shield and stop The Grinch before time runs out!',
      stepsLive: [
        'No teams or rivals here — EVERYONE plays together against The Grinch for 28 seconds!',
        'Once the battle starts, rapid-fire 4-choice English questions stream directly onto every student’s phone.',
        'Every correct answer from any classmate adds +1 Hit to the shared Polar Shield on the board.',
        'Reach the target number of hits before the 28-second alarm runs out and EVERY student wins +300 Christmas Cup points!'
      ],
      stepsTurn: [
        'No teams or rivals here — the WHOLE class collaborates together against The Grinch for 35 seconds!',
        'Once you press Start Battle, solve 6 rapid-fire questions together on the whiteboard as fast as possible.',
        'Each correct answer charges the Polar Shield bar closer to 100%.',
        'Fill the shield (6 hits) before time hits zero to defeat The Grinch and award +300 bonus points to EVERY team!'
      ],
      scoring: 'Win condition: Fill the Polar Shield before the clock expires → +300 Bonus Points for EVERY student/team!',
      tip: 'Shout out the right options quickly (or tap fast on phones) — teamwork is the only way to beat The Grinch!'
    },
    es: {
      title: 'El Grinch · Jefe Cooperativo',
      goal: '¡Unid a toda la clase como un solo equipo para cargar el Escudo Polar y frenar al Grinch antes de que acabe el tiempo!',
      stepsLive: [
        'Aquí no hay rivales: ¡TODA la clase juega unida contra El Grinch durante 28 segundos!',
        'Al empezar la batalla, aparecerán preguntas rápidas de 4 opciones directamente en el móvil de cada alumno.',
        'Cada respuesta correcta de cualquier compañero suma +1 impacto en el Escudo Polar compartido de la pizarra.',
        'Si alcanzáis el objetivo de impactos antes de que termine el tiempo, ¡TODA la clase gana +300 puntos en la Copa de Navidad!'
      ],
      stepsTurn: [
        'Aquí no hay rivales: ¡TODA la clase colabora junta contra El Grinch durante 35 segundos!',
        'Al pulsar Iniciar Batalla, resolved juntos 6 preguntas rápidas en la pizarra lo más deprisa posible.',
        'Cada acierto carga la barra del Escudo Polar hacia el 100%.',
        'Completad los 6 impactos antes de llegar a 0 s para derrotar al Grinch y sumar +300 puntos extra a TODOS los equipos.'
      ],
      scoring: 'Victoria cooperativa: Llenar el Escudo Polar antes de tiempo → ¡+300 puntos extra para CADA alumno o equipo!',
      tip: 'Ayudaos en voz alta en clase (o responded sin parar en los móviles): ¡el trabajo en equipo es la clave!'
    }
  }
};

export function renderInstructionsBox(gameId, isLive, lang = 'en') {
  const entry = GAME_INSTRUCTIONS[gameId] || GAME_INSTRUCTIONS.showdown;
  const safeLang = lang === 'es' ? 'es' : 'en';
  const copy = entry[safeLang] || entry.en;
  const steps = isLive ? copy.stepsLive : copy.stepsTurn;

  const headerLabel = safeLang === 'es' ? '📖 Cómo se juega' : '📖 How to Play';
  const modeBadge = safeLang === 'es'
    ? (isLive ? '📱 Modo Móviles' : '🖥️ Por Turnos')
    : (isLive ? '📱 Live Mobile' : '🖥️ Turn-Based');
  const toggleText = safeLang === 'es' ? '🇬🇧 Back to English' : '🇪🇸 Traducir al español';
  const scoringLabel = safeLang === 'es' ? 'Puntuación:' : 'Scoring:';
  const tipLabel = safeLang === 'es' ? 'Consejo:' : 'Tip:';

  return `
    <div class="instructions-box" data-inst-game="${escapeHtml(gameId)}" data-inst-live="${isLive ? '1' : '0'}" data-inst-lang="${safeLang}">
      <div class="instructions-header">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <strong style="font-size:0.95rem;">${headerLabel}</strong>
          <span class="pill" style="padding:2px 9px; font-size:0.74rem;">${modeBadge}</span>
        </div>
        <button type="button" class="btn btn-ice btn-sm inst-toggle-btn">${toggleText}</button>
      </div>
      <p class="instructions-goal">${escapeHtml(copy.goal)}</p>
      <ol class="instructions-list">
        ${steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}
      </ol>
      <div class="instructions-meta">
        <div><strong>🏆 ${scoringLabel}</strong> ${escapeHtml(copy.scoring)}</div>
        <div><strong>💡 ${tipLabel}</strong> ${escapeHtml(copy.tip)}</div>
      </div>
    </div>
  `;
}

export function wireInstructionsBox(rootEl, onLangChange = null) {
  if (!rootEl) return;
  rootEl.querySelectorAll('.instructions-box').forEach(box => {
    const btn = box.querySelector('.inst-toggle-btn');
    if (!btn) return;
    btn.onclick = () => {
      const gameId = box.dataset.instGame;
      const isLive = box.dataset.instLive === '1';
      const curLang = box.dataset.instLang === 'es' ? 'es' : 'en';
      const nextLang = curLang === 'en' ? 'es' : 'en';
      SFX.tick();

      const wrapper = document.createElement('div');
      wrapper.innerHTML = renderInstructionsBox(gameId, isLive, nextLang).trim();
      const freshBox = wrapper.firstElementChild;
      if (freshBox && box.parentNode) {
        box.parentNode.replaceChild(freshBox, box);
        wireInstructionsBox(freshBox.parentNode, onLangChange);
      }
      if (typeof onLangChange === 'function') {
        onLangChange(nextLang);
      }
    };
  });
}
