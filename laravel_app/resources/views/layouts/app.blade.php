<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
  <meta http-equiv="Pragma" content="no-cache">
  <meta http-equiv="Expires" content="0">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>@yield('title', 'Capstone Smart Warehouse Dashboard (Laravel MVC)')</title>
  
  <!-- 🌓 EARLY THEME INITIALIZATION SCRIPT (ANTI-FOUC) -->
  <script>
    (function() {
      try {
        var savedTheme = localStorage.getItem('capstone_theme_mode') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
      } catch (e) {}
    })();
  </script>

  <!-- Google Fonts: Inter & Montserrat -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Montserrat:wght@500;600;700;800;900&display=swap" rel="stylesheet">

  <!-- FontAwesome 6 Icons -->
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

  <!-- Custom Corporate Light CSS -->
  <link rel="stylesheet" href="{{ asset('assets/css/style.css') }}">

  <!-- Third-Party Libraries (CDN) -->
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js"></script>
</head>
<body>

  <!-- Top App Header Partial -->
  @include('partials.header')

  <!-- Main Content Wrapper -->
  <main class="main-wrapper">
    @yield('content')
  </main>

  <!-- Modals & Overlay Partials -->
  @include('partials.modals')

  <!-- Toast Pop-up Container -->
  <div id="toast-container" style="position: fixed; bottom: 24px; right: 24px; z-index: 99999; display: flex; flex-direction: column; gap: 10px; pointer-events: none;"></div>

  <style>
    @keyframes ptl-pulse-glow {
      0% { transform: scale(0.98); box-shadow: 0 0 10px rgba(0, 210, 255, 0.4); }
      50% { transform: scale(1.02); box-shadow: 0 0 25px rgba(0, 210, 255, 0.9); }
      100% { transform: scale(0.98); box-shadow: 0 0 10px rgba(0, 210, 255, 0.4); }
    }
    @keyframes ptl-dot-blink {
      0%, 100% { opacity: 1; filter: drop-shadow(0 0 6px currentColor); }
      50% { opacity: 0.25; filter: none; }
    }
    /* Animasi Garis Penunjuk Arah Mengalir (Looping Flowing Path: Komputer -> Rak Tujuan) */
    @keyframes ptl-flow-dash {
      from { stroke-dashoffset: 30; }
      to { stroke-dashoffset: 0; }
    }
    .ptl-flowing-beam {
      animation: ptl-flow-dash 0.75s linear infinite;
    }
    /* 100% Sinkronisasi Ritme Audio-Visual 1150ms: titt(0-140ms) - jeda(140-260ms) - titt(260-400ms) - jeda(400-520ms) - titt(520-660ms) - jeda panjang(660-1150ms) */
    @keyframes ptl-sync-rhythm {
      0%, 12.17% { opacity: 1; filter: drop-shadow(0 0 14px #10dc60); }
      12.18%, 22.60% { opacity: 0.35; filter: none; }
      22.61%, 34.78% { opacity: 1; filter: drop-shadow(0 0 14px #10dc60); }
      34.79%, 45.21% { opacity: 0.35; filter: none; }
      45.22%, 57.39% { opacity: 1; filter: drop-shadow(0 0 14px #10dc60); }
      57.40%, 100% { opacity: 0.35; filter: none; }
    }
    .ptl-svg-rack-active {
      animation: ptl-sync-rhythm 1.15s infinite;
    }
  </style>

  <!-- JavaScript Modules in Order (with ?v=ptl5 Cache Busting) -->
  <script src="{{ asset('core/api.js?v=ptl5') }}"></script>
  <script src="{{ asset('core/main.js?v=ptl5') }}"></script>
  <script src="{{ asset('features/notif.js?v=ptl5') }}"></script>
  <script src="{{ asset('features/kpi_handler.js?v=ptl5') }}"></script>
  <script src="{{ asset('features/catalog.js?v=ptl5') }}"></script>
  <script src="{{ asset('features/urgent_flow.js?v=ptl5') }}"></script>
  <script src="{{ asset('features/history.js?v=ptl5') }}"></script>
  <script src="{{ asset('features/visualisasi.js?v=ptl5') }}"></script>
  <script src="{{ asset('features/data_pendukung.js?v=ptl5') }}"></script>
  <script src="{{ asset('features/dynamic_excel.js?v=ptl5') }}"></script>
</body>
</html>

