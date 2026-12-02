<!-- TAB 3: Visualisasi Data -->
<section id="view-visualisasi" class="tab-content">
  <!-- Summary Mini Cards -->
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 1.5rem;">
    <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 1rem 1.25rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <span style="font-size: 0.78rem; font-weight: 700; color: #047857; text-transform: uppercase; display: block;">Material Stok Aman (&gt; 5)</span>
      <strong id="visCountAman" style="font-size: 1.6rem; color: #065f46; font-family: 'Montserrat', sans-serif;">0 SKU</strong>
    </div>

    <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 1rem 1.25rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <span style="font-size: 0.78rem; font-weight: 700; color: #b45309; text-transform: uppercase; display: block;">Material Stok Menipis (1 - 5)</span>
      <strong id="visCountMenipis" style="font-size: 1.6rem; color: #92400e; font-family: 'Montserrat', sans-serif;">0 SKU</strong>
    </div>

    <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 1rem 1.25rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <span style="font-size: 0.78rem; font-weight: 700; color: #b91c1c; text-transform: uppercase; display: block;">Material Stok Habis (0)</span>
      <strong id="visCountHabis" style="font-size: 1.6rem; color: #991b1b; font-family: 'Montserrat', sans-serif;">0 SKU</strong>
    </div>

    <div style="background: #f0f9ff; border-left: 4px solid #0284c7; padding: 1rem 1.25rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <span style="font-size: 0.78rem; font-weight: 700; color: #0284c7; text-transform: uppercase; display: block;">Total Kuantitas Fisik (SOH)</span>
      <strong id="visTotalSoh" style="font-size: 1.6rem; color: #0369a1; font-family: 'Montserrat', sans-serif;">0 Barang</strong>
    </div>
  </div>

  <!-- Charts Grid -->
  <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 16px; margin-bottom: 16px;">
    <div class="chart-card" style="background: white; border-radius: 8px; padding: 1.25rem; border: 1px solid #cbd5e1; box-shadow: 0 2px 6px rgba(0,0,0,0.04);">
      <div class="chart-header" style="margin-bottom: 1rem;">
        <h3 style="margin: 0; font-size: 1rem; color: #112a46; font-weight: 800;">
          <i class="fa-solid fa-chart-column" style="color: #0284c7; margin-right: 6px;"></i> Distribusi Stok per Bidang &amp; Unit
        </h3>
      </div>
      <div style="position: relative; height: 320px;">
        <canvas id="chartDistribusiKategori"></canvas>
      </div>
    </div>

    <div class="chart-card" style="background: white; border-radius: 8px; padding: 1.25rem; border: 1px solid #cbd5e1; box-shadow: 0 2px 6px rgba(0,0,0,0.04);">
      <div class="chart-header" style="margin-bottom: 1rem;">
        <h3 style="margin: 0; font-size: 1rem; color: #112a46; font-weight: 800;">
          <i class="fa-solid fa-chart-pie" style="color: #10b981; margin-right: 6px;"></i> Status Ketersediaan Stok
        </h3>
      </div>
      <div style="position: relative; height: 320px;">
        <canvas id="chartStatusStok"></canvas>
      </div>
    </div>
  </div>

  <!-- Line Chart Full Width: Tren Pengambilan Barang -->
  <div class="chart-card" style="background: white; border-radius: 8px; padding: 1.25rem; border: 1px solid #cbd5e1; box-shadow: 0 2px 6px rgba(0,0,0,0.04);">
    <div class="chart-header" style="margin-bottom: 1rem;">
      <h3 style="margin: 0; font-size: 1rem; color: #112a46; font-weight: 800;">
        <i class="fa-solid fa-chart-line" style="color: #0284c7; margin-right: 6px;"></i> Tren Aktivitas Pengambilan Material
      </h3>
    </div>
    <div style="position: relative; height: 260px;">
      <canvas id="chartTrenPengambilan"></canvas>
    </div>
  </div>
</section>

