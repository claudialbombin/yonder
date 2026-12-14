/*
 * Every visible string on the site, keyed by language. Elements opt in with
 * data-i18n="key" (text) or data-i18n-attr="attribute:key" (attributes).
 */
window.TRANSLATIONS = {
  en: {
    meta_title: 'Yonder - rest your eyes, on schedule',
    meta_description:
      'A quiet desktop app that pauses your screen on a schedule so your eyes get to rest. Free, private, for macOS, Windows and Linux.',

    notfound_meta_title: 'Page not found - Yonder',
    notfound_title: 'Nothing to see here.',
    notfound_text: 'This page does not exist. A good moment to look into the distance.',
    notfound_button: 'Back to Yonder',

    skip_link: 'Skip to content',
    nav_how: 'How it works',
    nav_features: 'Features',
    nav_download: 'Download',
    nav_github: 'GitHub',
    nav_home: '← Claudia López',
    lang_label: 'Language',

    hero_eyebrow: 'For long days at the screen',
    hero_title: 'Look up. Look far. Breathe.',
    hero_pitch:
      'Yonder is a quiet desktop app that pauses your screen on a schedule, so your eyes get to rest before they get tired.',
    hero_download: 'Download for {os}',
    hero_download_generic: 'Download Yonder',
    hero_other: 'Other platforms',
    hero_note: 'Free and open source. No account, no tracking.',
    hero_try: 'Try it now: follow the dot.',

    phase_in: 'Breathe in',
    phase_hold: 'Hold',
    phase_out: 'Breathe out',

    how_title: 'How it works',
    how_lead:
      'Work as usual. Yonder keeps time in the background and steps in only when it is time to pause.',
    how_work_title: 'Work',
    how_work_time: '50 min',
    how_work_text:
      'A quiet countdown runs while you use your computer. Sleep and the lock screen do not count.',
    how_micro_title: 'Short break',
    how_micro_time: '60 sec',
    how_micro_text:
      'The screen softly frosts over and asks you to look into the distance. Then it fades away on its own.',
    how_long_title: 'Long break',
    how_long_time: '5 min',
    how_long_text: 'Every fourth break becomes a short session of guided box breathing.',
    how_loop: 'Then the cycle starts again',
    diagram_label:
      'Diagram: 50 minutes of work, then a 60 second break. Every fourth time, the break is a 5 minute breathing exercise instead. Then back to work.',
    diagram_work: 'Work',
    diagram_micro: 'Short break',
    diagram_long: 'Long break',
    diagram_every: 'every 4th cycle',
    diagram_other: 'cycles 1 to 3',

    features_title: 'Small, calm and out of the way',
    f_micro_title: 'Micro-breaks',
    f_micro_text:
      'A full minute to let your eyes refocus on something far away, on every monitor at once.',
    f_breath_title: 'Box breathing',
    f_breath_text:
      'A five-minute guided rhythm of four seconds in, hold, out and hold, every fourth break.',
    f_tray_title: 'Lives in the tray',
    f_tray_text:
      'Pause, resume or take a break now from the menu bar or system tray. No windows to manage.',
    f_config_title: 'Your rhythm',
    f_config_text:
      'Change the work interval, the length of each break and how often the long one comes around.',
    f_login_title: 'Starts with you',
    f_login_text: 'Optionally launches when you sign in, so you never have to remember to open it.',
    f_private_title: 'Private by design',
    f_private_text:
      'No accounts, no analytics, no network requests at all. Your settings stay on your computer.',

    download_title: 'Download',
    download_lead: 'Free for macOS, Windows and Linux.',
    download_recommended: 'For this device',
    dl_mac_title: 'macOS',
    dl_mac_detail: 'Universal app for Apple Silicon and Intel. macOS 13 or later.',
    dl_mac_button: 'Download .dmg',
    dl_mac_note:
      'If macOS blocks the first launch, go to System Settings > Privacy & Security and choose Open Anyway.',
    dl_win_title: 'Windows',
    dl_win_detail: 'Installer for 64-bit Windows 10 and 11.',
    dl_win_button: 'Download .exe',
    dl_win_note: 'If SmartScreen appears, choose More info, then Run anyway.',
    dl_linux_title: 'Linux',
    dl_linux_detail: 'Debian and Ubuntu package, RPM, or a portable AppImage for any distribution.',
    dl_linux_deb: '.deb',
    dl_linux_rpm: '.rpm',
    dl_linux_appimage: 'AppImage',
    dl_linux_note: 'Make the AppImage executable before running it.',
    download_all: 'All releases and release notes',

    footer_license: 'Released under the MIT License.',
    footer_source: 'Source code on GitHub',
    footer_privacy:
      'This site uses no cookies or analytics. It only remembers your language, in your browser. GitHub hosts it and may log visitor IP addresses for security.',
    footer_privacy_link: 'Privacy',
    footer_terms: 'Terms',
    footer_legal: 'Legal notice',
    footer_made: 'Made by',
    footer_rest: 'Now, look out of the window for a moment.',
  },

  es: {
    meta_title: 'Yonder - descansa la vista, a su hora',
    meta_description:
      'Una aplicación de escritorio tranquila que pausa tu pantalla cada cierto tiempo para que tus ojos descansen. Gratis, privada, para macOS, Windows y Linux.',

    notfound_meta_title: 'Página no encontrada - Yonder',
    notfound_title: 'Aquí no hay nada que ver.',
    notfound_text: 'Esta página no existe. Buen momento para mirar a lo lejos.',
    notfound_button: 'Volver a Yonder',

    skip_link: 'Saltar al contenido',
    nav_how: 'Cómo funciona',
    nav_features: 'Funciones',
    nav_download: 'Descargar',
    nav_github: 'GitHub',
    nav_home: '← Claudia López',
    lang_label: 'Idioma',

    hero_eyebrow: 'Para los días largos frente a la pantalla',
    hero_title: 'Levanta la vista. Mira lejos. Respira.',
    hero_pitch:
      'Yonder es una aplicación de escritorio tranquila que pausa tu pantalla cada cierto tiempo, para que tus ojos descansen antes de cansarse.',
    hero_download: 'Descargar para {os}',
    hero_download_generic: 'Descargar Yonder',
    hero_other: 'Otras plataformas',
    hero_note: 'Gratis y de código abierto. Sin cuentas ni rastreo.',
    hero_try: 'Pruébalo ahora: sigue el punto.',

    phase_in: 'Inspira',
    phase_hold: 'Mantén',
    phase_out: 'Espira',

    how_title: 'Cómo funciona',
    how_lead:
      'Trabaja como siempre. Yonder lleva la cuenta en segundo plano y solo aparece cuando toca hacer una pausa.',
    how_work_title: 'Trabajo',
    how_work_time: '50 min',
    how_work_text:
      'Una cuenta atrás silenciosa avanza mientras usas el ordenador. La suspensión y la pantalla bloqueada no cuentan.',
    how_micro_title: 'Pausa corta',
    how_micro_time: '60 s',
    how_micro_text:
      'La pantalla se cubre con un suave efecto esmerilado y te invita a mirar a lo lejos. Después desaparece sola.',
    how_long_title: 'Pausa larga',
    how_long_time: '5 min',
    how_long_text:
      'Cada cuarta pausa se convierte en una breve sesión de respiración cuadrada guiada.',
    how_loop: 'Y el ciclo vuelve a empezar',
    diagram_label:
      'Diagrama: 50 minutos de trabajo y luego una pausa de 60 segundos. Cada cuarta vez, la pausa es un ejercicio de respiración de 5 minutos. Después, de vuelta al trabajo.',
    diagram_work: 'Trabajo',
    diagram_micro: 'Pausa corta',
    diagram_long: 'Pausa larga',
    diagram_every: 'cada 4.º ciclo',
    diagram_other: 'ciclos 1 a 3',

    features_title: 'Pequeña, tranquila y discreta',
    f_micro_title: 'Micropausas',
    f_micro_text:
      'Un minuto entero para que tus ojos vuelvan a enfocar algo lejano, en todos los monitores a la vez.',
    f_breath_title: 'Respiración cuadrada',
    f_breath_text:
      'Un ritmo guiado de cinco minutos: cuatro segundos para inspirar, mantener, espirar y mantener, cada cuarta pausa.',
    f_tray_title: 'Vive en la bandeja',
    f_tray_text:
      'Pausa, reanuda o descansa ahora desde la barra de menús o la bandeja del sistema. Sin ventanas que gestionar.',
    f_config_title: 'Tu ritmo',
    f_config_text:
      'Cambia el intervalo de trabajo, la duración de cada pausa y cada cuánto llega la pausa larga.',
    f_login_title: 'Arranca contigo',
    f_login_text: 'Si quieres, se abre al iniciar sesión, para que nunca tengas que acordarte.',
    f_private_title: 'Privada por diseño',
    f_private_text:
      'Sin cuentas, sin analíticas y sin ninguna conexión a internet. Tus ajustes se quedan en tu ordenador.',

    download_title: 'Descargar',
    download_lead: 'Gratis para macOS, Windows y Linux.',
    download_recommended: 'Para este equipo',
    dl_mac_title: 'macOS',
    dl_mac_detail: 'App universal para Apple Silicon e Intel. macOS 13 o posterior.',
    dl_mac_button: 'Descargar .dmg',
    dl_mac_note:
      'Si macOS bloquea el primer arranque, ve a Ajustes del Sistema > Privacidad y seguridad y elige Abrir igualmente.',
    dl_win_title: 'Windows',
    dl_win_detail: 'Instalador para Windows 10 y 11 de 64 bits.',
    dl_win_button: 'Descargar .exe',
    dl_win_note: 'Si aparece SmartScreen, elige Más información y luego Ejecutar de todas formas.',
    dl_linux_title: 'Linux',
    dl_linux_detail:
      'Paquete para Debian y Ubuntu, RPM, o un AppImage portátil para cualquier distribución.',
    dl_linux_deb: '.deb',
    dl_linux_rpm: '.rpm',
    dl_linux_appimage: 'AppImage',
    dl_linux_note: 'Dale permisos de ejecución al AppImage antes de abrirlo.',
    download_all: 'Todas las versiones y notas de la versión',

    footer_license: 'Publicada bajo la licencia MIT.',
    footer_source: 'Código fuente en GitHub',
    footer_privacy:
      'Esta web no usa cookies ni analíticas. Solo recuerda tu idioma, en tu navegador. Está alojada en GitHub, que puede registrar la dirección IP de las visitas por seguridad.',
    footer_privacy_link: 'Privacidad',
    footer_terms: 'Términos',
    footer_legal: 'Aviso legal',
    footer_made: 'Hecho por',
    footer_rest: 'Ahora, mira por la ventana un momento.',
  },
};
