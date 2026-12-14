---
id: ventanas-y-fuga-espectral
titulo: Ventanas y fuga espectral
titulo_en: Windows and spectral leakage
alias:
  - fuga espectral
  - ventana de Hann
  - ventana de Hamming
  - taper
modulo: 11
submodulo: '11.7'
orden: 6
nivel: intermedio
prerrequisitos:
  - periodograma
etiquetas:
  - análisis espectral
  - ventanas
  - sesgo
  - resolución
resumen: >
  Cortar una serie en un tramo finito equivale a multiplicarla por una ventana rectangular, lo que reparte la potencia de
  cada frecuencia hacia sus vecinas. Las ventanas suaves reducen esa fuga a cambio de picos más anchos.
formula: 'I_w(\omega) = \frac{1}{\sum_t w_t^2}\left|\sum_{t=1}^{n} w_t\,(x_t - \bar{x})\,e^{-2\pi i\omega t}\right|^2'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: ventanas
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Si una onda completa exactamente 10 ciclos en los datos, su DFT tiene un solo pico limpio. Pero si completa 10.5 ciclos, el final de la serie no empalma con el inicio; la DFT, que trata los datos como si se repitieran, ve un salto brusco, y para representarlo necesita muchas frecuencias. La potencia del ciclo se "fuga" hacia frecuencias vecinas y aun lejanas. Eso es la **fuga espectral**, y puede tapar un ciclo débil situado cerca de uno fuerte.

La solución es atenuar los extremos de la serie antes de transformarla: multiplicarla por una **ventana** que vale casi 1 en el centro y baja suavemente a 0 en los bordes. El salto desaparece y la fuga lejana cae drásticamente. El precio es que el pico principal se ensancha: se pierde algo de capacidad para separar dos frecuencias muy próximas.

## Definición

:::definicion[Periodograma con ventana]
Con pesos $w_t$,

$$
I_w(\omega) = \frac{1}{\sum_t w_t^2}\left|\sum_{t=1}^{n} w_t\,(x_t - \bar{x})\,e^{-2\pi i\omega t}\right|^2.
$$

Su esperanza es la convolución de la densidad verdadera con $|W(\omega)|^2$, la transformada de la ventana. Ventanas usuales, para $t = 0, \dots, n - 1$:

- Rectangular: $w_t = 1$.
- Hann: $w_t = \tfrac{1}{2}\left(1 - \cos\frac{2\pi t}{n - 1}\right)$.
- Hamming: $w_t = 0.54 - 0.46\cos\frac{2\pi t}{n - 1}$.
:::

:::nota[Qué significa cada símbolo]
- $w_t$: peso de la ventana en el instante $t$.
- $I_w(\omega)$: periodograma con ventana.
- $W(\omega)$: transformada de Fourier de la ventana; su lóbulo principal fija la resolución y sus lóbulos laterales, la fuga.
:::

## Cómo usar la visualización

Una onda fuerte de 10.5 ciclos en 64 datos, que no cae en una frecuencia de Fourier, se suma a una onda débil cuya frecuencia y amplitud fijan los controles. El selector cambia la ventana. Al reproducir se ven la señal, la señal multiplicada por la ventana y el espectro en decibeles, junto a la fuga que produce la onda fuerte sola (línea punteada). Las lecturas dicen si la onda débil sobresale de esa fuga.

Experimentos sugeridos: con ventana rectangular, ver cómo la fuga de la onda fuerte tapa a la débil; con Hann, ver aparecer la débil; acercar la onda débil a 12 ciclos y ver que ninguna ventana la separa.

## Ejemplo

Una onda de amplitud 1 con 10.5 ciclos en $n = 64$ datos.

1. Con ventana rectangular, los coeficientes en $k = 10$ y $k = 11$ tienen la misma magnitud y la potencia cae despacio, como $1/(k - 10.5)^2$.
2. El primer lóbulo lateral de la rectangular está unos 13 dB por debajo del pico; el de Hann, unos 31 dB.
3. El lóbulo principal de Hann es el doble de ancho: separa frecuencias distanciadas por al menos 2 o 3 frecuencias de Fourier.

:::figura[La onda del ejemplo, 10.5 ciclos en 64 datos, con ventana rectangular: |X₁₀| y |X₁₁| son casi iguales y la potencia cae despacio a ambos lados.]{componente="SpectrumViz"}
```yaml
modo: ventanas
ventana: rectangular
amplitudDebil: 0
```
:::

## Propiedades

- **Compromiso** entre resolución (lóbulo principal angosto) y fuga (lóbulos laterales bajos).
- **Normalización.** Dividir entre $\sum w_t^2$ conserva la escala de la potencia.
- **Multitaper.** Promediar con varias ventanas ortogonales reduce también la varianza.

:::figura[Con ventana de Hann la fuga cae mucho más rápido y una onda débil de amplitud 0.02 en 16 ciclos sobresale del espectro.]{componente="SpectrumViz"}
```yaml
modo: ventanas
ventana: hann
ciclosDebil: 16
amplitudDebil: 0.02
```
:::

## Errores comunes

- **Aplicar la ventana sin quitar la media.** La media produce un pico en la frecuencia cero que se fuga.
- **Elegir la ventana por costumbre.** Depende de si importa más separar frecuencias cercanas o ver componentes débiles.
- **Comparar amplitudes de espectros con ventanas distintas sin normalizar.**

## Conexiones

Corrige el sesgo del [[periodograma]] causado por la periodicidad implícita de la [[transformada-de-fourier-discreta]]; se usa en cada tramo del [[espectrograma]].

## Formulario

:::formula[Periodograma con ventana]
$$
I_w(\omega) = \frac{1}{\sum_t w_t^2}\left|\sum_{t} w_t(x_t - \bar{x})e^{-2\pi i\omega t}\right|^2
$$

- $w_t$: ventana.
:::

:::formula[Ventana de Hann]
$$
w_t = \tfrac{1}{2}\left(1 - \cos\frac{2\pi t}{n - 1}\right)
$$

- $t = 0, \dots, n - 1$.
:::

:::formula[Ventana de Hamming]
$$
w_t = 0.54 - 0.46\cos\frac{2\pi t}{n - 1}
$$

- No llega a cero en los extremos.
:::
