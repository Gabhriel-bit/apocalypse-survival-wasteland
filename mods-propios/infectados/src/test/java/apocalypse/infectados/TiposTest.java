package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class TiposTest {
    @BeforeAll static void abre() { Datos.carga(); }

    @Test void cadaEspecialTieneSusPersonasYSoloLasSuyas() {
        for (Tipos.Tipo t : Tipos.todos()) { Set<Integer> v = new HashSet<>(); for (int s = 0; s < 400; s++) { int p = Quien.deOficio(t.oficio(), Quien.rasgo(Quien.mezcla(s), 1, 1 << 20)); assertTrue(p >= 0, t.id()); assertEquals(t.oficio(), Datos.personas[p].oficio); v.add(p); } assertTrue(v.size() >= 2, t.id() + " siempre es el mismo"); }
    }

    @Test void unZombiComunNuncaSaleVestidoDeEspecial() { for (int s = 0; s < 4000; s++) { int p = Quien.persona(Quien.mezcla(s)); assertTrue(p >= Quien.PRIMERA && !Datos.personas[p].oficio.startsWith("_"), Datos.personas[p].nombre); } }

    @Test void ningunaPersonaEspecialQuedaSinMob() { for (Datos.Persona p : Datos.personas) if (p.oficio.startsWith("_")) assertTrue(Tipos.todos().stream().anyMatch(t -> t.oficio().equals(p.oficio)) || Tipos.cero().oficio().equals(p.oficio), p.nombre); }

    /** Alto de la zona de golpe, medido en el juego con getHeight(). Los que no estan miden 1,95. */
    private static final java.util.Map<String, Float> ALTO = java.util.Map.of("rottencreatures:mummy", 2.25f, "rottencreatures:dead_beard", 2.05f, "rottencreatures:immortal", 2f, "mutantszombies:spitter", 2.5f, "mutantszombies:blister_zombie", 2.4f, "mutantszombies:split_head_zombie", 2.35f, "mutantszombies:zombie_brute", 2.7f, "mutantszombies:mutant_brute", 3.85f, "mutantszombies:rotten_mutant", 2.7f, "mutantmonsters:mutant_zombie", 3.2f);
    @Test void elCuerpoLlenaSuZonaDeGolpe() {
        for (Tipos.Tipo t : Tipos.todos()) { if (Tipos.rastrero(t)) continue; float alto = 0; int n = 0; for (Datos.Persona p : Datos.personas) if (p.oficio.equals(t.oficio())) { n++; alto += (p.junta[Datos.h("head") * 3 + 1] + .47f) * t.escala() * .975f; } alto /= n; float z = ALTO.getOrDefault(t.id(), 1.95f); assertTrue(alto > z * .88f && alto < z * 1.12f, t.id() + " mide " + alto + " y su zona de golpe " + z); }
    }

    /** Regla de escala: un infectado comun mide de 1,76 a 1,89 m: a menos de 10 % de su zona de golpe, que mide 1,95. */
    @Test void unInfectadoComunMideComoUnaPersona() { float a = 9, b = 0; for (int s = 0; s < 5000; s++) { float e = Quien.escala(Quien.mezcla(s)) * 1.875f; a = Math.min(a, e); b = Math.max(b, e); } assertTrue(a > 1.95f * .9f && b < 1.9f, a + " a " + b); assertEquals(.975f, (a + b) / 2 / 1.875f, .01f); }

    @Test void elTamanoSiguePareciendoseAlDeSuCajaDeGolpe() { for (Tipos.Tipo t : Tipos.todos()) { boolean grande = t.id().contains("mutant"); assertTrue(t.escala() > .9f && t.escala() < (grande ? 2.1f : 1.2f), t.id()); } }

    @Test void elGolpazoSubeAvisaYCaeATiempo() {
        assertEquals(0, Tipos.golpazo(-1, 8, 12, 16, 24)[0]); assertArrayEquals(new float[]{1, 1}, Tipos.golpazo(8, 8, 12, 16, 24), 1e-4f); assertArrayEquals(new float[]{1, -1}, Tipos.golpazo(12, 8, 12, 16, 24), 1e-4f); assertEquals(0, Tipos.golpazo(24, 8, 12, 16, 24)[0]);
        float a = 0; for (float t = 0; t <= 8; t += .5f) { float w = Tipos.golpazo(t, 8, 12, 16, 24)[0]; assertTrue(w >= a); a = w; }
    }

    @Test void cadaGolpeEstaArribaAntesYAbajoEnElTickDelDaño() {
        for (Tipos.Tipo t : Tipos.todos()) { int[] g = Tipos.golpe(t.oficio()); if (g == null) continue; assertEquals(1, Tipos.golpe(g, g[0] * .6f / g[1])[1], .01f, t.id()); assertArrayEquals(new float[]{1, -1}, Tipos.golpe(g, g[0] / (float) g[1]), .01f, t.id()); assertEquals(0, Tipos.golpe(g, -1)[0]); assertEquals(0, Tipos.golpe(g, .9999f)[0], .01f); }
    }

    @Test void losDosMutantesConElMismoNombreNoSeConfunden() { assertEquals("_mutante", Tipos.de("mutantszombies:mutant_zombie").oficio()); assertEquals("_mutant_zombie", Tipos.de("mutantmonsters:mutant_zombie").oficio()); }

    @Test void hayUnMineroPorCadaMaterial() { Set<Integer> v = new HashSet<>(); for (int k = 0; k < 4; k++) v.add(Quien.deOficio("_undead_miner", k)); assertEquals(4, v.size()); }

    @Test void pacienteCeroTieneSuPropioCuerpoYNoSeSorteaEntreLosMutantes() { assertTrue(Quien.deOficio(Tipos.cero().oficio(), 5) >= 0); assertNotEquals(Tipos.cero().oficio(), Tipos.de("mutantmonsters:mutant_zombie").oficio()); }

    @Test void losEspasmosVienenEnRachasYNoSePasan() {
        int quieto = 0; for (int k = 0; k < 2000; k++) { float a = Tipos.temblor(k * .05f, .3f, 0, true), b = Tipos.temblor(k * .05f, .3f, 1, false); assertTrue(Math.abs(a) <= 1.001f && Math.abs(b) <= 1.001f); if (a == 0) quieto++; } assertTrue(quieto > 600 && quieto < 1900, "quieto " + quieto);
    }

    @Test void unBrazoTiesoVuelveAlDescansoSinRomperElGiro() {
        Pose p = new Pose(); int h = Datos.h("uarm_r"); for (int i = 0; i < Datos.nh; i++) p.q[i * 4 + 3] = 1; p.gira(h, 60, 20); p.frena(h, .5f); float n = 0; for (int i = 0; i < 4; i++) n += p.q[h * 4 + i] * p.q[h * 4 + i]; assertEquals(1, n, 1e-4); float w = p.q[h * 4 + 3]; p.frena(h, 1); assertTrue(p.q[h * 4 + 3] >= w); assertEquals(1, p.q[h * 4 + 3], 1e-4);
    }

    @Test void soloElQueYaLlevaAlgoALaEspaldaSeLoSacaParaLaMochilaDelJugador() {
        assertFalse(Datos.personas[Quien.deOficio("vecino", 0)].cargado()); assertTrue(Datos.personas[Quien.deOficio("soldado_signals", 0)].cargado()); assertTrue(Datos.personas[Quien.deOficio("_zombie_player", 0)].cargado());
        for (Datos.Persona p : Datos.personas) { float e = p.espalda(); assertTrue(e <= -.10f && e > -.70f, p.nombre + " " + e); }
    }

    /** Se vio en el juego: el brazo se levantaba solo dos decimas antes de pegar, y el zombi terminaba con la cabeza dentro del jugador. */
    @Test void elGolpeSeVeVenirYElZombiSeParaAntes() {
        float c = 0; int visto = 0; for (int t = 0; t < 20; t++) { float o = Tipos.espera(true, t >= 11, t); c += (o - c) * (t < 3 ? .7f : t >= 11 ? .45f : .25f); if (c > .4f) visto++; } assertTrue(visto >= 9, "ticks con el brazo arriba: " + visto); assertTrue(c > .9f);
        assertEquals(0, Tipos.espera(false, true, 20)); assertEquals(0, Tipos.espera(true, false, 60)); assertEquals(0, Tipos.aparta(1.2)); assertEquals(.30f, Tipos.aparta(.6), .001); assertTrue(.6 + Tipos.aparta(.6) >= .9);
    }

    /** De noche se perdian. El brillo existe solo en los que avisan algo, se ve de cerca y de lejos, y suma pocas caras. */
    @Test void brillanSoloLosQueAvisanAlgo() {
        Set<String> con = Set.of("_burned", "_undead_miner", "_zap", "_crawler", "_mutant_zombie", "_patient_zero", "_zombie_brute", "_mutant_brute", "_rotten_mutant");
        for (Datos.Persona p : Datos.personas) for (int l = 0; l < 4; l++) { int n = 0; for (Datos.Malla m : p.nivel[l]) if (m.capa == 7) n += m.nc; assertEquals(con.contains(p.oficio), n > 0, p.nombre + " nivel " + l); assertTrue(n <= 30, p.nombre + " " + n); }
        for (String o : con) { float max = 0, min = 9; for (int t = 0; t < 4000; t++) { float b = Tipos.brillo(o, t, .3f, false); assertTrue(b >= 0 && b <= 1); max = Math.max(max, b); min = Math.min(min, b); } assertTrue(max > .4f, o); if (o.equals("_zap")) assertEquals(0, min); else assertTrue(min > .2f, o); }
        int on = 0; for (int t = 0; t < 4000; t++) if (Tipos.brillo("_zap", t, .3f, false) > 0) on++; assertTrue(on > 200 && on < 1400, "chispas " + on); assertEquals(0, Tipos.brillo("vecino", 5, 0, false));
    }

    /** Al frenarse para pegar, el juego dejaba el torso de costado y el brazo salia para otro lado. */
    @Test void quienPegaQuedaDeFrente() {
        assertEquals(0, Tipos.encara(75, false, 0)); assertTrue(75 - Tipos.encara(75, true, 0) < 15); assertTrue(-75 - Tipos.encara(-75, true, 0) > -15); assertEquals(0, Tipos.encara(60, true, 2), 1e-4, "andando manda el paso");
    }
    /** Con shader no se veia nada a 15 bloques. */
    @Test void conShaderElBrilloSube() { for (float b : new float[]{.2f, .42f, .8f, 1}) for (boolean o : new boolean[]{true, false}) { assertTrue(Tipos.ajusta(b, true, o) > Tipos.ajusta(b, false, o) || Tipos.ajusta(b, true, o) == 1); assertTrue(Tipos.ajusta(b, true, o) <= 1); } assertTrue(Tipos.ajusta(.42f, true, true) > .8f); assertEquals(0, Tipos.ajusta(0, true, true)); }

    /** La escupida se ve venir: junta aire echado atras, la cabeza va adelante cuando sale, y no hay salto entre un aviso del mob y el otro. */
    @Test void laEscupidaSeVeVenir() {
        float[] nada = Tipos.escupe(-1, -1), aire = Tipos.escupe(8.5f, -1), sale = Tipos.escupe(-1, 1.5f), fin = Tipos.escupe(-1, 10); assertEquals(0, nada[0]); assertArrayEquals(new float[]{1, 1}, aire, .01f); assertArrayEquals(new float[]{1, -1}, sale, .01f); assertEquals(0, fin[0]); assertEquals(0, Tipos.escupe(-1, 500)[0]);
        assertArrayEquals(Tipos.escupe(10, -1), Tipos.escupe(-1, 0), .001f); assertArrayEquals(Tipos.escupe(10, -1), Tipos.escupe(13, -1), .001f);      // si el aviso llega tarde, espera
        float a = 0; for (int k = 0; k <= 200; k++) { float t = k / 10f; float[] g = t < 10 ? Tipos.escupe(t, -1) : Tipos.escupe(-1, t - 10); float h = g[0] * g[1]; assertTrue(Math.abs(h - a) < .17f, "salto en " + t); a = h; }
        assertEquals(10, Tipos.golpe("_spitter")[0], "el daño de cerca cae en el tick 10");
    }
}
