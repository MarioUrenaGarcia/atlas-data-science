---
id: filtro-de-savitzky-golay
titulo: Filtro de Savitzky-Golay
titulo_en: Savitzky-Golay filter
alias:
  - suavizamiento polinomial local
  - filtro SG
modulo: 11
submodulo: '11.2'
orden: 10
nivel: intermedio
prerrequisitos:
  - promedio-movil-centrado
  - caracteristicas-polinomiales
etiquetas:
  - suavizamiento
  - polinomio local
  - mínimos cuadrados
  - picos
resumen: >
  El filtro de Savitzky-Golay suaviza ajustando por mínimos cuadrados un polinomio de grado bajo a cada ventana y tomando
  su valor en el centro. Equivale a un promedio móvil con pesos fijos que conserva mejor los picos.
formula: '\hat{y}_t = \sum_{j=-k}^{k} c_j\,y_{t+j}'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: savitzky-golay
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Un espectrómetro registra la intensidad de luz en cientos de longitudes de onda, con ruido. Un promedio móvil quita el ruido, pero también aplana los picos: en la cima de un pico, los vecinos están más abajo y el promedio queda por debajo del máximo real. El **filtro de Savitzky-Golay** evita ese efecto ajustando, en cada ventana, una parábola (o un polinomio de grado bajo) por mínimos cuadrados y tomando su valor en el centro. Como una parábola puede curvarse, sigue la cima mucho mejor que una recta horizontal.

Lo práctico es que no hace falta ajustar un polinomio en cada punto. Como los datos están equiespaciados, el valor central del ajuste es siempre la misma combinación lineal de los datos de la ventana, con coeficientes que se calculan una sola vez. El filtro es entonces un promedio móvil centrado con pesos especiales, algunos negativos.

## Definición

:::definicion[Filtro de Savitzky-Golay]
Con ventana de $2k + 1$ puntos y polinomio de grado $d$, se ajusta por mínimos cuadrados $p(j) = a_0 + a_1 j + \cdots + a_d j^d$ a los puntos $(j, y_{t+j})$, $j = -k, \dots, k$, y se toma $\hat{y}_t = p(0) = a_0$. Equivalentemente,

$$
\hat{y}_t = \sum_{j=-k}^{k} c_j\,y_{t+j},
$$

donde los coeficientes $c_j$ son la primera fila de $(\mathbf{V}^\top\mathbf{V})^{-1}\mathbf{V}^\top$, con $\mathbf{V}$ la matriz de Vandermonde de entradas $j^p$.
:::

:::nota[Qué significa cada símbolo]
- $k$: puntos a cada lado; $2k + 1$: tamaño de la ventana.
- $d$: grado del polinomio, menor que $2k + 1$.
- $a_0, \dots, a_d$: coeficientes del polinomio ajustado en la ventana.
- $c_j$: peso del dato $y_{t+j}$.
- $\mathbf{V}$: matriz con filas $(1, j, j^2, \dots, j^d)$.
:::

## Cómo usar la visualización

Una señal con tres picos de distinto ancho y ruido se suaviza con Savitzky-Golay y con el promedio móvil centrado de la misma ventana. Al reproducir, el polinomio ajustado a cada ventana se dibuja sobre ella y su centro deja la curva suavizada; el encabezado escribe la suma ponderada del punto actual. Abajo, las barras son los pesos $c_j$ del filtro, con los negativos destacados. Los controles cambian $k$ y el grado. Las lecturas comparan la altura del pico más alto en la señal verdadera, en Savitzky-Golay y en el promedio móvil.

Experimentos sugeridos: con grado 0, comprobar que coincide con el promedio móvil; con grado 2, comparar la altura del pico entre los dos métodos; aumentar $k$ y ver cómo cambian los pesos de los extremos.

## Ejemplo

Con $k = 2$ y grado 2, los pesos son $c = \tfrac{1}{35}(-3, 12, 17, 12, -3)$. En un pico con datos $(4, 8, 10, 8, 4)$:

1. Savitzky-Golay: $\tfrac{1}{35}(-12 + 96 + 170 + 96 - 12) = \tfrac{338}{35} = 9.66$.
2. Promedio móvil de 5: $(4 + 8 + 10 + 8 + 4)/5 = 6.8$.
3. El máximo real es 10: Savitzky-Golay lo conserva casi completo y el promedio lo reduce un tercio.

:::figura[El pico 4, 8, 10, 8, 4 con k = 2 y grado 2: Savitzky-Golay da 9.66 en el centro y el promedio móvil de 5 puntos, 6.8.]{componente="TimeSeriesDecomposer"}
```yaml
modo: savitzky-golay
datos: [4, 8, 10, 8, 4]
k: 2
grado: 2
```
:::

## Propiedades

- **Exacto para polinomios.** Un polinomio de grado $\le d$ pasa sin cambio por el filtro.
- **Grado 0 o 1.** Con $d = 0$ o $d = 1$ el filtro es el promedio móvil centrado simple, porque el término lineal no afecta al centro de una ventana simétrica.
- **Derivadas.** Otras filas de la misma matriz dan estimaciones suaves de las derivadas.

:::figura[Con grado 0 los pesos son todos iguales y la curva de Savitzky-Golay coincide con el promedio móvil de la misma ventana.]{componente="TimeSeriesDecomposer"}
```yaml
modo: savitzky-golay
k: 4
grado: 0
```
:::

## Errores comunes

- **Grado alto con ventana corta.** El polinomio sigue el ruido y casi no suaviza.
- **Esperar valores en los extremos.** La ventana simétrica no cabe al principio ni al final sin un tratamiento especial.
- **Usarlo para pronosticar.** Es un filtro centrado, que necesita datos a ambos lados.

:::figura[Grado 4 con solo 5 puntos por ventana: el polinomio pasa por todos los datos y la curva reproduce el ruido sin suavizarlo.]{componente="TimeSeriesDecomposer"}
```yaml
modo: savitzky-golay
k: 2
grado: 4
```
:::

## Conexiones

Generaliza el [[promedio-movil-centrado]] con una regresión polinomial local, es un caso del [[promedio-movil-ponderado]] con pesos fijos y comparte con el [[filtro-de-hodrick-prescott]] la idea de suavizar por mínimos cuadrados.

## Formulario

:::formula[Filtro como combinación lineal]
$$
\hat{y}_t = \sum_{j=-k}^{k} c_j\,y_{t+j}
$$

- $c_j$: pesos del filtro; $k$: puntos a cada lado.
:::

:::formula[Pesos cuadráticos con cinco puntos]
$$
c = \tfrac{1}{35}(-3, 12, 17, 12, -3)
$$

- Pesos para $k = 2$ y grado 2 o 3.
:::
