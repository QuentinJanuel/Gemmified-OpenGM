// What GL.cs imports as "webgl2": every call into webgl2.js passes through here, and draws the
// triangles GL.cs has queued in wasm memory (GL.QueueTriangles) before it runs. Nothing can change
// GL state, read pixels or end the frame without a call, so the queue is always drawn under the
// state it was queued in. Only armTriangleFlush and setTriangleQueue skip the flush: neither
// touches GL. A name webgl2.js gains but this list lacks fails loudly as a missing import.

const calls = await import(`./webgl2.js${new URL(import.meta.url).search}`);

let queue = 0; // address of GL.cs's queue: [0] vertex count, [1] cached unit-0 texture, vertices
let stride = 0;
let armed = false;

function flush() {
    if (queue === 0) return;
    const header = globalThis.getDotnetRuntime(0).localHeapViewI32();
    // GL.cs skips a unit-0 rebind while this still names the texture; any call may change it.
    header[(queue >> 2) + 1] = -1;
    const count = header[queue >> 2];
    if (count === 0) return;
    header[queue >> 2] = 0;
    const start = queue + 8;
    calls.drawTriangles(globalThis.getDotnetRuntime(0).localHeapViewU8().subarray(start, start + count * stride), count);
}

export function setTriangleQueue(address, vertexSize) {
    queue = address;
    stride = vertexSize;
}

// The draws at the end of a frame have no call after them: flush once the engine returns to JS,
// which is before the worker's frame is presented.
export function armTriangleFlush() {
    if (armed) return;
    armed = true;
    queueMicrotask(() => {
        armed = false;
        flush();
    });
}

const gated = {};
for (const [name, call] of Object.entries(calls)) {
    gated[name] = (...args) => {
        flush();
        return call(...args);
    };
}

export const flushTriangles = flush;

export const {
    resizeCanvas, createTexture, textureStorage2D, textureSubImage2DBytes, textureParameter,
    bindTextureUnit, bindTexture, deleteTexture, getTextureWidth, getTextureHeight,
    getTextureSubImage, genVertexArray, genBuffer, bindVertexArray, bindBuffer, vertexAttribPointer,
    enableVertexAttribArray, bufferDataBytes, drawArrays, viewport, clearColor, clear, enable,
    disable, depthMask, depthFunc, cullFace, frontFace, blendFunc, blendFuncSeparate, blendEquation,
    colorMask, getFramebufferBinding, getGlString, createShader, shaderSource, compileShader,
    getShaderParam, getShaderInfoLog, createProgram, attachShader, linkProgram, bindAttribLocation,
    getProgramParam, getProgramInfoLog, deleteShader, useProgram, getUniformLocation,
    getActiveUniformName, getActiveUniformSize, getActiveUniformType, uniform1f, uniform1i,
    uniform2f, uniform2i, uniform3f, uniform3i, uniform4f, uniform4i, uniform1fv, uniform1iv,
    uniformMatrix4fvBytes, bindFramebuffer, createFramebuffer, namedFramebufferTexture,
    checkNamedFramebufferStatus, deleteFramebuffer, getFramebufferColorTexture, blitNamedFramebuffer,
    readPixels,
} = gated;
