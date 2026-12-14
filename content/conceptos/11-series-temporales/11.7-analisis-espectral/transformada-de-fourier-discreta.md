---
id: transformada-de-fourier-discreta
titulo: Transformada de Fourier discreta
titulo_en: Discrete Fourier transform
alias:
  - DFT
  - transformada discreta de Fourier
modulo: 11
submodulo: '11.7'
orden: 1
nivel: intermedio
prerrequisitos:
  - frecuencia-periodo-y-graficas-estacionales
etiquetas:
  - análisis espectral
  - frecuencias
  - senoidales
  - números complejos
resumen: >
  La transformada de Fourier discreta reescribe n datos como una suma de n ondas senoidales de frecuencias fijas. Cada
  coeficiente dice cuánta amplitud y qué fase tiene la serie en una frecuencia.
formula: 'X_k = \sum_{t=0}^{n-1} x_t\,e^{-2\pi i k t / n},\qquad k = 0, \dots, n - 1'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: dft
referencias:
  - clave: shumway-stoffer
  - clave: brockwell-davis
publicado: true
---

## Intuición

Un acorde de guitarra suena como un solo sonido, pero está hecho de varias notas a la vez. Un afinador digital las separa: dice qué frecuencias están presentes y con qué intensidad. La **transformada de Fourier discreta** hace lo mismo con cualquier serie de $n$ datos: la expresa como suma de ondas senoidales cuyas frecuencias son 0, 1, 2, ... ciclos a lo largo de toda la serie, y para cada frecuencia da un número complejo cuyo módulo es la amplitud de esa onda y cuyo ángulo es su fase.

La idea de fondo es que cada coeficiente mide la correlación de la serie con una onda de esa frecuencia. Si la serie contiene un ciclo de 12 meses, el coeficiente de la frecuencia correspondiente será grande; si no, será pequeño. No se pierde información: con los $n$ coeficientes se reconstruye exactamente la serie original.

## Definición

:::definicion[Transformada de Fourier discreta]
Para $x_0, \dots, x_{n-1}$,

$$
X_k = \sum_{t=0}^{n-1} x_t\,e^{-2\pi i k t / n}, \qquad k = 0, \dots, n - 1,
$$

y la transformada inversa es

$$
x_t = \frac{1}{n}\sum_{k=0}^{n-1} X_k\,e^{2\pi i k t / n}.
$$

La frecuencia del coeficiente $k$ es $f_k = k/n$ ciclos por observación. Para datos reales, $X_{n-k} = \overline{X_k}$, así que basta con $k = 0, \dots, \lfloor n/2 \rfloor$.
:::

:::nota[Qué significa cada símbolo]
- $x_t$: dato en el instante $t$; $n$: número de datos.
- $X_k$: coeficiente complejo de la frecuencia $k$; $|X_k|$: su magnitud; $\arg X_k$: su fase.
- $i$: unidad imaginaria; $e^{-2\pi i k t/n} = \cos(2\pi k t/n) - i\sin(2\pi k t/n)$.
- $f_k$: frecuencia en ciclos por observación; $\overline{X_k}$: conjugado complejo.
:::

## Cómo usar la visualización

Se construye una señal de 64 datos sumando hasta tres cosenos, con el número de ciclos y la amplitud de cada uno en los controles, más ruido. A la derecha aparecen las magnitudes $|X_k|$ para todo $k$, con el espejo de cada pico en $n - k$. Al reproducir, la señal se reconstruye agregando una frecuencia a la vez, de la más intensa a la más débil, y las barras usadas cambian de color.

Experimentos sugeridos: con una sola onda de 5 ciclos, ver un pico en $k = 5$ y su espejo en $k = 59$; sumar una segunda onda y ver un segundo pico; comparar la reconstrucción con dos frecuencias con la señal con ruido.

## Ejemplo

Datos $x = (1, 0, -1, 0)$, con $n = 4$.

1. $X_0 = 1 + 0 - 1 + 0 = 0$: la media es cero.
2. $X_1 = 1 + 0 \cdot e^{-i\pi/2} + (-1)e^{-i\pi} + 0 = 1 + 1 = 2$.
3. $X_2 = 1 \cdot e^{0} + (-1)\,e^{-2\pi i} = 1 - 1 = 0$; $X_3 = \overline{X_1} = 2$.
4. Toda la energía está en $k = 1$: un ciclo completo en cuatro datos, $x_t = \cos(\pi t/2)$.

:::figura[Los datos del ejemplo, (1, 0, -1, 0): la transformada es (0, 2, 0, 2) y toda la energía está en k = 1 y su espejo k = 3.]{componente="SpectrumViz"}
```yaml
modo: dft
datos: [1, 0, -1, 0]
```
:::

## Propiedades

- **Linealidad.** La transformada de una suma es la suma de las transformadas.
- **Parseval.** $\sum_t x_t^2 = \frac{1}{n}\sum_k |X_k|^2$.
- **Periodicidad implícita.** La DFT trata la serie como si se repitiera; el salto entre el final y el inicio produce fuga espectral.

:::figura[Una sola onda de 5 ciclos con amplitud 1 sin ruido: dos picos de magnitud 32, en k = 5 y en k = 59, y nada en el resto.]{componente="SpectrumViz"}
```yaml
modo: dft
ondas:
  - ciclos: 5
    amplitud: 1
ruido: 0
```
:::

## Errores comunes

- **Leer la frecuencia en índices sin convertir.** $k$ ciclos en $n$ datos equivalen a periodo $n/k$.
- **Interpretar la mitad superior del espectro.** Para datos reales es el espejo de la inferior.
- **Esperar picos exactos con frecuencias no enteras.** La energía se reparte entre coeficientes vecinos.

## Conexiones

Usa números complejos para descomponer una serie en [[frecuencia-periodo-y-graficas-estacionales|frecuencias]]; se calcula con la [[transformada-rapida-de-fourier-fft]] y es la base del [[periodograma]] y la [[densidad-espectral-de-potencia]].

## Formulario

:::formula[Transformada directa]
$$
X_k = \sum_{t=0}^{n-1} x_t\,e^{-2\pi i k t / n}
$$

- $x_t$: datos; $k$: índice de frecuencia; $n$: número de datos.
:::

:::formula[Transformada inversa]
$$
x_t = \frac{1}{n}\sum_{k=0}^{n-1} X_k\,e^{2\pi i k t / n}
$$

- Reconstruye exactamente los datos.
:::

:::formula[Identidad de Parseval]
$$
\sum_{t=0}^{n-1} x_t^2 = \frac{1}{n}\sum_{k=0}^{n-1} |X_k|^2
$$

- La energía se conserva entre tiempo y frecuencia.
:::
