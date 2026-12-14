---
id: transformada-rapida-de-fourier-fft
titulo: Transformada rápida de Fourier (FFT)
titulo_en: Fast Fourier transform
alias:
  - FFT
  - algoritmo de Cooley-Tukey
modulo: 11
submodulo: '11.7'
orden: 2
nivel: intermedio
prerrequisitos:
  - transformada-de-fourier-discreta
etiquetas:
  - algoritmos
  - análisis espectral
  - divide y vencerás
  - complejidad
resumen: >
  La transformada rápida de Fourier calcula la DFT de n datos en del orden de n log n operaciones en lugar de n², dividiendo
  el problema en transformadas de los datos pares e impares.
formula: 'X_k = E_k + e^{-2\pi i k/n}\,O_k,\qquad X_{k + n/2} = E_k - e^{-2\pi i k/n}\,O_k'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: fft
referencias:
  - clave: brockwell-davis
publicado: true
---

## Intuición

Calcular la DFT directamente exige, para cada una de las $n$ frecuencias, sumar $n$ productos: $n^2$ operaciones. Con un millón de datos son un billón de operaciones. La **transformada rápida de Fourier** aprovecha una simetría: la DFT de $n$ datos se puede armar a partir de dos DFT de $n/2$ datos, una con los datos de posición par y otra con los de posición impar. Cada una de esas se divide a su vez, hasta llegar a transformadas de un solo dato, que son triviales.

Al recombinar, cada par de resultados produce dos coeficientes con una suma y una resta (la operación llamada mariposa). Hay $\log_2 n$ niveles de división y en cada uno se hacen del orden de $n$ operaciones, en total unas $n\log_2 n$. Para un millón de datos son unos 20 millones de operaciones en vez de un billón: la diferencia entre segundos y días.

## Definición

:::definicion[FFT de Cooley-Tukey de base 2]
Para $n$ potencia de 2, sean $E_k$ y $O_k$ las DFT de longitud $n/2$ de $(x_0, x_2, \dots)$ y $(x_1, x_3, \dots)$. Entonces, para $k = 0, \dots, n/2 - 1$,

$$
X_k = E_k + \omega_n^k\,O_k, \qquad X_{k + n/2} = E_k - \omega_n^k\,O_k, \qquad \omega_n = e^{-2\pi i / n}.
$$

Aplicada recursivamente, el número de operaciones es $T(n) = 2T(n/2) + O(n) = O(n\log n)$.
:::

:::nota[Qué significa cada símbolo]
- $E_k$, $O_k$: DFT de los datos pares e impares.
- $\omega_n$: raíz $n$-ésima de la unidad; $\omega_n^k$: factor de giro.
- $T(n)$: número de operaciones para longitud $n$.
:::

## Cómo usar la visualización

Se muestra el diagrama de mariposas de una FFT de 8 datos: los datos entran en orden de bits invertidos y se combinan en tres etapas; al reproducir, cada etapa se resalta y se escriben los valores intermedios en sus nodos, hasta llegar a la transformada. Abajo, un panel compara en escala logarítmica el número de productos de la DFT directa, $n^2$, con el de la FFT, $\tfrac{n}{2}\log_2 n$; el control fija el tamaño marcado.

Experimentos sugeridos: seguir un coeficiente desde los datos hasta el resultado; llevar el exponente a 20, más de un millón de datos, y comparar los dos conteos en las lecturas.

## Ejemplo

$x = (1, 2, 3, 4)$, $n = 4$.

1. Pares $(1, 3)$: $E_0 = 4$, $E_1 = -2$. Impares $(2, 4)$: $O_0 = 6$, $O_1 = -2$.
2. $\omega_4 = -i$.
3. $X_0 = 4 + 6 = 10$; $X_2 = 4 - 6 = -2$.
4. $X_1 = -2 + (-i)(-2) = -2 + 2i$; $X_3 = -2 - 2i$.

:::figura[Los datos del ejemplo, (1, 2, 3, 4), en dos etapas: 10, -2 + 2i, -2 y -2 - 2i.]{componente="SpectrumViz"}
```yaml
modo: fft
datos: [1, 2, 3, 4]
```
:::

## Propiedades

- **Exacta.** Da el mismo resultado que la DFT directa, salvo redondeo.
- **Longitudes arbitrarias.** Existen variantes para factores primos distintos de 2; también se rellena con ceros.
- **Convolución rápida.** El producto de transformadas permite convoluciones en $O(n\log n)$.

## Errores comunes

- **Creer que es una aproximación.** Es un algoritmo exacto.
- **Rellenar con ceros esperando más resolución.** Interpola el espectro, no agrega información.
- **Olvidar la normalización.** Las bibliotecas difieren en dónde ponen el factor $1/n$.

## Conexiones

Calcula la [[transformada-de-fourier-discreta]] de forma eficiente y hace práctico el [[periodograma]], el [[espectrograma]] y el filtrado en frecuencia.

## Formulario

:::formula[Mariposa]
$$
X_k = E_k + \omega_n^k O_k, \qquad X_{k + n/2} = E_k - \omega_n^k O_k
$$

- $\omega_n = e^{-2\pi i/n}$; $E_k$, $O_k$: transformadas de pares e impares.
:::

:::formula[Complejidad]
$$
T(n) = 2T(n/2) + O(n) = O(n\log n)
$$

- Frente a $O(n^2)$ de la DFT directa.
:::
