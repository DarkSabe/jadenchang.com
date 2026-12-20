// Offscreen WebGL for the decorative morpho. The page keeps its native
// image visible until a complete frame is ready.
(() => {
  "use strict";

  const mix = (a,b,t) => a+(b-a)*t;
  // Coordinates follow the thorax. Each row gives the two wing seams at
  // that distance along the body. Leave the antennae on the middle mesh.
  function geometry() {
    const seams = [
      [-740, -310, 340], [-350, -205, 217], [-240, -152, 113], [-170, -104, 65],
      [-112, -64, 48], [-80, -47, 40], [-45, -33, 27], [-25, -33, 25],
      [0, -31, 24], [22, -31, 20], [40, -28, 14], [56, -25, 9],
      [88, -34, 14], [132, -37, 17], [198, -27, 12], [260, -12, 5], [825, -12, 5]
    ];
    const vertices = [], indices = [];
    let row = 0;
    // Small quads follow the curved shell and the trailing tips. Normalized
    // UVs sample the same local WebP as the accessible, script-free page.
    for (let i = 1; i < seams.length; i++) {
      const a = seams[i - 1], b = seams[i];
      const steps = Math.ceil((b[0] - a[0]) / 22);
      for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
        const [v, left, right] = b.map((end, k) => mix(a[k], end, j / steps));
        // Separate edge vertices let a forewing pass in front of the
        // antennae. Keep each hinge on the thorax even past the shoulder.
        const strips = [
          [-790, left, 36, Math.max(left, -34)],
          [left, right, 8, null],
          [right, 800, 36, Math.min(right, 28)]
        ];
        const stride = 83;
        for (const [from, to, columns, pivot] of strips) {
          for (let col = 0; col <= columns; col++) {
            const u = mix(from, to, col / columns);
            const x = 618 + (2 * u - v) / Math.sqrt(5);
            const y = 555 + (u + 2 * v) / Math.sqrt(5);
            const k = vertices.length / 5;
            vertices.push(u, v, pivot ?? u, x / 1402, y / 1122);
            if (row && col) indices.push(k - stride - 1, k - stride, k, k, k - 1, k - stride - 1);
          }
        }
        row++;
      }
    }
    return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
  }

  // One depth-tested draw. Rotate the two sides in 3D about their roots,
  // with curved membranes, a delayed hindwing beat and a raised thorax.
  function createWings(canvas) {
    const gl = canvas.getContext("webgl2", {
      alpha: true, antialias: false, powerPreference: "low-power", stencil: false
    });
    if (!gl) return null;
    const program = gl.createProgram();
    function shader(type, source) {
      const part = gl.createShader(type);
      gl.shaderSource(part, source);
      gl.compileShader(part);
      gl.attachShader(program, part);
      gl.deleteShader(part);
    }
    shader(gl.VERTEX_SHADER, `#version 300 es
      layout(location=0) in vec3 joint;
      layout(location=1) in vec2 uv;
      uniform vec4 pose;
      uniform float scale;
      uniform vec2 look;
      out vec2 tex;
      out vec2 surface;
      out vec3 light;
      mat2 turn(float a) {
        float c = cos(a), s = sin(a);
        return mat2(c,s,-s,c);
      }
      void main() {
        tex = uv;
        float root = joint.z;
        float span = joint.x - root;
        float side = sign(span);
        float r = abs(span) / 740.;
        float v = joint.y;
        float rear = smoothstep(-5.,160.,v - max(0.,-joint.x)*.38 + 44.);
        float lift = mix(pose.x,pose.y,rear);
        float angle = lift * (1.08 - .21*r) + .085*sin(r*3.14);
        float depth = sin(angle)*abs(span) + 34.*sin(r*3.14);
        float shell = max(0., 1. - dot(joint.xy/vec2(32.,117.),joint.xy/vec2(32.,117.)));
        vec3 p = vec3(root+cos(angle)*span, v, depth+31.*shell);
        p.xz = turn(.21*look.x + pose.z) * p.xz;
        p.yz = turn(-.17*look.y) * p.yz;
        p.xy = turn(.463648 + pose.w) * p.xy;
        float w = 1. - p.z/3200.;
        gl_Position = vec4(scale*(p.xy + vec2(-83.,-6.)*w)/vec2(925.32,-740.52), -p.z/1400., w);
        surface = .5 + gl_Position.xy / w * vec2(.66,-.66);
        light = vec3(r, angle * side, p.z*.0016);
      }`);
    shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      in vec2 tex;
      in vec2 surface;
      in vec3 light;
      uniform sampler2D enamel;
      uniform vec2 look;
      uniform vec3 lamp;
      uniform float gleam;
      out vec4 pixel;
      void main() {
        vec3 c = texture(enamel, tex, -.42).rgb;
        float value = max(c.r,max(c.g,c.b));
        if (value < .022 || any(lessThan(tex,vec2(0.))) || any(greaterThan(tex,vec2(1.)))) discard;
        // Reflected strips of light move at different rates in the polished
        // silver and the deeper blue glass. Keep the cutouts perfectly dark.
        float facing = light.y + look.x*.29 + look.y*.18;
        float band = tex.x + .32*tex.y + facing*.27 - gleam;
        float flash = 1. - smoothstep(0.,.086,abs(band));
        float silver = smoothstep(.14,.67,c.r);
        float glint = 1. - smoothstep(.0,.13,abs(band-.065*c.b));
        // The spot is in projected coordinates so it follows the actual
        // cursor, including when the page has scrolled or the wings bank.
        vec2 d = (surface - lamp.xy) * vec2(1.,.8);
        float spot = lamp.z * max(0.,1.-12.*dot(d,d));
        float caustic = (1.-smoothstep(.0,.032,abs(d.x+.29*d.y+.04*(c.b-.5)))) * spot;
        vec3 reflection = mix(vec3(.22,.46,.88),vec3(.82,.92,1.),silver);
        c *= 1. - .19*abs(facing) + light.z*.21;
        c += value * reflection * (.27*spot + .37*caustic + .17*glint + .32*flash*silver);
        c.r += value * .095 * max(0.,facing) * light.x;
        pixel = vec4(c,1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const { vertices, indices } = geometry();
    for (const [target, data] of [[gl.ARRAY_BUFFER, vertices], [gl.ELEMENT_ARRAY_BUFFER, indices]]) {
      gl.bindBuffer(target, gl.createBuffer());
      gl.bufferData(target, data, gl.STATIC_DRAW);
    }
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.enable(gl.DEPTH_TEST);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const pose = gl.getUniformLocation(program,"pose");
    const size = gl.getUniformLocation(program,"scale");
    const look = gl.getUniformLocation(program,"look");
    const lamp = gl.getUniformLocation(program,"lamp");
    const gleam = gl.getUniformLocation(program,"gleam");
    let texture;
    return function draw(art, { x, y, lift, rear, bank, roll, shine, scale, mx, my, light }) {
      if (gl.isContextLost()) return false;
      if (texture !== art) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
        gl.generateMipmap(gl.TEXTURE_2D);
        texture = art;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(pose, lift, rear, bank, roll);
      gl.uniform1f(size,scale);
      gl.uniform2f(look, x, y);
      gl.uniform3f(lamp,mx,my,light);
      gl.uniform1f(gleam, shine);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      return true;
    };
  }

  let canvas, paint, image, pose;

  function render() {
    if (!pose || !image) return;
    if (canvas.width !== pose.width) canvas.width = pose.width;
    if (canvas.height !== pose.height) canvas.height = pose.height;
    postMessage(paint(image, pose) ? "frame" : "lost");
  }

  function prepare() {
    paint = createWings(canvas);
    if (!paint) postMessage("unavailable");
    else render();
  }

  self.onmessage = ({data}) => {
    if (data.canvas) {
      canvas = data.canvas;
      canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault();
        postMessage("lost");
      });
      canvas.addEventListener("webglcontextrestored", prepare);
      prepare();
    } else if (data.image) {
      image?.close();
      image = data.image;
    } else if (paint) {
      pose = data;
      render();
    }
  };
})();
