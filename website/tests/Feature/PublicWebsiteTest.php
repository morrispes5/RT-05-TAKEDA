<?php

namespace Tests\Feature;

use App\Support\SiteContent;
use Tests\TestCase;

/**
 * ============================================
 * PublicWebsiteTest — Public routes & content rendering tests
 * ============================================
 */
class PublicWebsiteTest extends TestCase
{
    /**
     * Test: all public and demo routes render without database.
     */
    public function test_all_public_and_demo_routes_render_without_database(): void
    {
        foreach (SiteContent::paths() as $path) {
            $response = $this->get($path);
            $response->assertOk()->assertSee('lang="id"', false);
            $this->assertSame(1, substr_count($response->getContent(), '<h1'), $path);
        }
    }

    /**
     * Test: unknown routes and unknown content are not silently served.
     */
    public function test_unknown_routes_and_unknown_content_are_not_silently_served(): void
    {
        foreach (['/admin', '/artikel/tidak-ada', '/dokumentasi/tidak-ada', '/pengurus/tidak-ada', '/pengurus/iuran/tidak-ada', '/pengurus/warga', '/tidak-ada'] as $path) {
            $this->get($path)->assertNotFound();
        }
    }

    /**
     * Test: pengurus prototype only has content tools and no server writes.
     */
    public function test_pengurus_prototype_only_has_content_tools_and_no_server_writes(): void
    {
        foreach (['/pengurus', '/pengurus/artikel', '/pengurus/dokumentasi', '/pengurus/artikel/editor', '/pengurus/dokumentasi/editor'] as $path) {
            $this->get($path)->assertOk()->assertSee('Pratinjau')
                ->assertSee('tidak mengubah website publik')
                ->assertDontSee('href="/pengurus/warga"', false)
                ->assertSee('href="/pengurus/iuran"', false);
            $this->post($path)->assertStatus(405);
        }
        $this->get('/pengurus/masuk')->assertDontSee('type="password"', false);
    }

    /** ADR64: tanpa API, tab Iuran memakai contoh fiktif di browser; server tidak menerima tulisan apa pun. */
    public function test_dues_tab_runs_on_sample_data_without_an_api(): void
    {
        $this->get('/pengurus/iuran')->assertOk()->assertSee('data-mode="demo"', false)->assertSee('Contoh, tidak tersimpan')
            ->assertSee('noindex, nofollow')->assertDontSee('type="password"', false);
        $this->post('/pengurus/iuran')->assertStatus(405);
    }

    /**
     * Test: event album uses real assets without an unconfirmed year.
     */
    public function test_event_album_uses_real_assets_without_an_unconfirmed_year(): void
    {
        $this->get('/dokumentasi/perayaan-17-agustus')->assertOk()->assertSee('Perayaan 17 Agustus')->assertDontSee('17 Agustus 2026');
        foreach (SiteContent::albums() as $album) {
            foreach ($album['photos'] as $photo) {
                $this->assertFileExists(public_path(ltrim($photo['src'], '/')));
                $this->assertNotEmpty($photo['alt']);
            }
        }
    }

    /**
     * Test: footer and profil use maps link and published address.
     */
    public function test_footer_and_profil_use_maps_link_and_published_address(): void
    {
        $maps = SiteContent::mapsUrl();
        $this->get('/')->assertOk()->assertSee($maps, false)->assertSee('Taman Kedaung, Ciputat');
        $this->get('/profil')->assertOk()
            ->assertSee('Perum Taman Kedaung')
            ->assertSee('15445')
            ->assertSee('Mawar 12A/13')
            ->assertSee($maps, false);
        $this->get('/kontak')->assertOk()->assertSee($maps, false)->assertSee('15445');
    }

    /**
     * Test: profile has confirmed chairman and anonymous officers.
     * ADR43: bendahara Mas Wirawan boleh dipublikasikan; sekretaris tetap anonim.
     */
    public function test_profile_has_confirmed_chairman_and_anonymous_officers(): void
    {
        // ADR43: bendahara Mas Wirawan boleh dipublikasikan; sekretaris tetap anonim.
        $this->get('/profil')->assertSee('Agus Ferdiansyah')
            ->assertSee('Wirawan')
            ->assertSee('Nama belum dipublikasikan')
            ->assertDontSee('menunggu konfirmasi pengurus');
    }

    /**
     * Test: photo variants exist and do not request nonexistent 1600 portrait.
     */
    public function test_photo_variants_exist_and_do_not_request_nonexistent_1600_portrait(): void
    {
        foreach (SiteContent::photos() as $slug => $photo) {
            foreach ($photo['ukuran'] as $width) {
                $this->assertFileExists(public_path("images/dokumentasi/$slug-$width.webp"));
            }
        }
        $this->get('/dokumentasi')->assertDontSee('peraturan-lapangan-1600.webp');
    }

    /**
     * Test: articles use calculated reading time and health source.
     */
    public function test_articles_use_calculated_reading_time_and_health_source(): void
    {
        foreach (SiteContent::articles() as $article) {
            $this->get('/artikel/'.$article['slug'])->assertOk()
                ->assertSee($article['minutes'].' menit baca')
                ->assertSee('Bukan pengumuman resmi RT');
        }
        $this->get('/artikel/cara-mencuci-tangan')->assertSee('20 detik')
            ->assertSee('https://www.cdc.gov/clean-hands/about/index.html');
    }
}
