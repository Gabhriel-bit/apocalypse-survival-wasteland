package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import com.google.gson.JsonParser;
import java.io.File;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class LugaresTest {
    @BeforeAll static void abre() { Datos.carga(); }
    static Lugares.Lugar lee(String s) { return Lugares.lee(JsonParser.parseString(s).getAsJsonObject()); }

    @Test void cadaLugarSaleConSusPesosYSuResto() { org.junit.jupiter.api.Assumptions.assumeTrue(Datos.personas.length > 90, "faltan los 16 oficios"); 
        Lugares.Lugar l = lee("{\"estructuras\":[\"a:b\"],\"oficios\":{\"gasolinera\":3,\"mecanico\":1},\"resto\":0.2}"); Map<String, Integer> n = new HashMap<>(); java.util.Random r = new java.util.Random(3);
        for (int i = 0; i < 20000; i++) { int p = Lugares.elige(l, Quien.semilla(new UUID(r.nextLong(), r.nextLong()))); n.merge(p < 0 ? "resto" : Datos.personas[p].oficio, 1, Integer::sum); }
        assertEquals(3, n.size(), n.toString()); assertEquals(.2, n.get("resto") / 20000., .02); assertEquals(.6, n.get("gasolinera") / 20000., .02); assertEquals(.2, n.get("mecanico") / 20000., .02);
    }

    @Test void unOficioQueNoExisteSeRechaza() { assertThrows(IllegalArgumentException.class, () -> lee("{\"estructuras\":[],\"oficios\":{\"mago\":1}}")); assertThrows(IllegalArgumentException.class, () -> lee("{\"estructuras\":[],\"oficios\":{}}")); }

    @Test void losLugaresIncluidosSonValidos() throws Exception { org.junit.jupiter.api.Assumptions.assumeTrue(Datos.personas.length > 90, "faltan los 16 oficios"); 
        File[] fs = new File("src/main/resources/data/infectados/infectados/lugares").listFiles(); assertNotNull(fs); assertTrue(fs.length >= 4); for (File f : fs) assertDoesNotThrow(() -> lee(Files.readString(f.toPath())), f.getName());
    }

    @Test void hayDieciseisOficiosConSeisPersonasYOchoConCuatro() { org.junit.jupiter.api.Assumptions.assumeTrue(Datos.personas.length > 90, "faltan los 16 oficios"); 
        Map<String, Integer> n = new HashMap<>(); for (int i = Quien.PRIMERA; i < Quien.comunes(); i++) n.merge(Datos.personas[i].oficio.startsWith("soldado_") ? "soldado" : Datos.personas[i].oficio, 1, Integer::sum);
        java.util.Set<String> nuevos = java.util.Set.of("bombero", "cazador", "granjero", "preso", "traje", "guardia", "repartidor", "evacuado"); assertEquals(24, n.size()); n.forEach((o, x) -> assertEquals(o.equals("soldado") ? 16 : nuevos.contains(o) ? 4 : 6, x, o));
    }

    @Test void cadaUnidadTieneDosSoldadosYSoldadoValeParaTodas() { org.junit.jupiter.api.Assumptions.assumeTrue(Datos.personas.length > 90, "faltan los 16 oficios"); 
        java.util.Set<String> u = new java.util.TreeSet<>(); for (int k = 0; k < 400; k++) { int p = Quien.deOficio("soldado", k); assertTrue(p >= Quien.PRIMERA); u.add(Datos.personas[p].oficio); } assertEquals(8, u.size(), u.toString());
        for (String o : u) { java.util.Set<Integer> dos = new java.util.HashSet<>(); for (int k = 0; k < 9; k++) dos.add(Quien.deOficio(o, k)); assertEquals(2, dos.size(), o); } assertEquals(-1, Quien.deOficio("sold", 0));
    }

    @Test void losOficiosRepetidosDelPackNoSalen() throws Exception {
        java.util.Random r = new java.util.Random(5); java.util.Set<Integer> v = new java.util.HashSet<>(); for (int i = 0; i < 40000; i++) { int p = Quien.persona(Quien.semilla(new UUID(r.nextLong(), r.nextLong()))); v.add(p); assertFalse(Quien.FRENADOS.contains(Datos.personas[p].oficio)); }
        int salen = 0; for (int i = Quien.PRIMERA; i < Quien.comunes(); i++) if (!Quien.FRENADOS.contains(Datos.personas[i].oficio)) salen++; assertEquals(salen, v.size());
        for (File f : new File("src/main/resources/data/infectados/infectados/lugares").listFiles()) for (String o : lee(Files.readString(f.toPath())).oficios().keySet()) assertFalse(Quien.FRENADOS.contains(o), f.getName() + " " + o);
    }

    @Test void losVivosDeLasEscenasNoSalenDeZombi() { java.util.Random r = new java.util.Random(3); for (int i = 0; i < 20000; i++) assertFalse(Datos.personas[Quien.persona(Quien.semilla(new UUID(r.nextLong(), r.nextLong())))].oficio.startsWith("_")); }

    @Test void unEdificioValeParaTodasSusPartesYNoParaOtroParecido() {
        for (String x : new String[]{"apocalypse:hospital", "apocalypse:hospital_0_2", "apocalypse:pueblo_hospital_1_1n"}) assertTrue(Lugares.es("apocalypse:hospital", x), x);
        for (String x : new String[]{"apocalypse:hospitales_0", "otro:hospital", "apocalypse:casa_0_1"}) assertFalse(Lugares.es("apocalypse:hospital", x), x); assertThrows(IllegalArgumentException.class, () -> lee("{\"oficios\":{\"medico\":1}}"));
    }
}
