package apocalypse.infectados.mixin;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.WorldGenRegion;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.state.BlockState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Mientras se genera un chunk, el juego busca dónde poner animales y le pide la forma a los bloques. El poste de Immersive Engineering
 * mira entonces a su vecino; en el borde ese vecino es de un chunk que todavía no está, y el servidor se cierra. Acá responde que no hay
 * nada conectado. Solo vale durante la generación: con el chunk hecho, el poste se ve y choca como siempre.
 */
@Pseudo
@Mixin(targets = "blusunrize.immersiveengineering.common.blocks.generic.PostBlock", remap = false)
abstract class PosteEnElBorde {
    @Inject(method = "hasConnection", at = @At("HEAD"), cancellable = true, remap = false)
    private static void infectados$sinVecino(BlockState estado, Direction lado, BlockGetter mundo, BlockPos pos, CallbackInfoReturnable<Boolean> r) {
        if (mundo instanceof WorldGenRegion region && !region.hasChunk((pos.getX() + lado.getStepX()) >> 4, (pos.getZ() + lado.getStepZ()) >> 4)) r.setReturnValue(false);
    }
}
