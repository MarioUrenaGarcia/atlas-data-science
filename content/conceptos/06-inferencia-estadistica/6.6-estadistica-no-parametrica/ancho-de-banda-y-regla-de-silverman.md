---
id: ancho-de-banda-y-regla-de-silverman
titulo: Ancho de banda y regla de Silverman
titulo_en: Bandwidth selection and Silverman's rule of thumb
alias:
  - regla práctica de Silverman
  - selección del ancho de banda
  - regla de Scott
modulo: 6
submodulo: '6.6'
orden: 11
nivel: intermedio
prerrequisitos:
  - estimacion-de-densidad-por-kernel
  - descomposicion-del-ecm-en-sesgo-y-varianza
etiquetas:
  - no paramétrica
  - densidad
  - suavizado
  - sesgo y varianza
resumen: >
  El ancho de banda controla el compromiso entre sesgo y varianza de una estimación por kernel. La
  regla de Silverman da un valor práctico, h = 0.9 min(s, RIC/1.34) n^(-1/5), óptimo si los datos son normales.
formula: 'h_S = 0.9\,\min\Big(s,\ \frac{\text{RIC}}{1.34}\Big)\,n^{-1/5}'
visualizacion:
  componente: SmoothingLab
  parametros:
    modo: ancho-de-banda
    n: 100
    forma: bimodal
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

En una estimación por kernel, el ancho de banda $h$ es la escala a la que se mira a los datos. Con $h$ pequeño se ve cada detalle, incluido el ruido: cada grupito de observaciones produce un pico (mucha varianza). Con $h$ grande se ve solo la forma general y se borran rasgos reales, como dos jorobas que se funden en una (mucho sesgo). El mejor $h$ equilibra ambos errores y se hace más pequeño a medida que hay más datos, pero despacio: con 32 veces más datos se reduce a la mitad.

La regla de Silverman resuelve el problema para el caso en que los datos fueran normales y usa ese resultado como receta general. Es rápida y funciona bien con densidades de una sola joroba, pero tiende a suavizar de más cuando hay varias.

## Definición

:::definicion[Ancho de banda óptimo y regla de Silverman]
El error cuadrático integrado medio de $\hat{f}_h$ se aproxima por
$$
\text{ECIM}(h) \approx \frac{h^4}{4}\sigma_K^4 R(f'') + \frac{R(K)}{nh},
$$
que se minimiza en
$$
h_{\text{ópt}} = \Big(\frac{R(K)}{\sigma_K^4 R(f'')}\Big)^{1/5} n^{-1/5}.
$$
Si $f$ es normal con desviación $\sigma$ y $K$ es gaussiano, $h_{\text{ópt}} = 1.06\,\sigma\,n^{-1/5}$ (regla de Scott). La **regla de Silverman** reemplaza $\sigma$ por una estimación robusta y reduce la constante para no suavizar de más en densidades con varias jorobas:
$$
h_S = 0.9\,\min\Big(s,\ \frac{\text{RIC}}{1.34}\Big)\,n^{-1/5}.
$$
:::

:::nota[Qué significa cada símbolo]
- $\text{ECIM}(h)$: error cuadrático integrado medio, $\mathbb{E}\int(\hat{f}_h - f)^2$; $h$: ancho de banda; $n$: tamaño de muestra.
- $\sigma_K^2 = \int u^2 K(u)\,du$; $R(K) = \int K^2$; $R(f'') = \int (f'')^2$: curvatura total de la densidad verdadera.
- $h_{\text{ópt}}$: ancho de banda óptimo; $\sigma$: desviación estándar de la población; $s$: desviación estándar muestral.
- $\text{RIC}$: rango intercuartílico muestral; $1.34$: RIC de la normal estándar; $h_S$: ancho de banda de Silverman.
:::

## Cómo usar la visualización

El ancho de banda recorre valores de muy pequeño a muy grande. Arriba se ve la estimación gaussiana con el $h$ actual (azul) contra la densidad verdadera (verde). Abajo, el error cuadrático integrado de cada $h$ en escala logarítmica: el punto ámbar es el $h$ actual, la línea naranja la regla de Silverman y el círculo verde el mejor $h$ de la rejilla. Las lecturas comparan Silverman y Scott.

Experimentos sugeridos:

1. Detener la animación al inicio y al final para ver los dos extremos: picos espurios contra una sola joroba.
2. Cambiar la población a normal: el mejor ancho ya no queda a la izquierda de la regla, porque con una sola joroba suavizar más no borra ningún rasgo.
3. Con la población bimodal, subir $n$ a 500: el mejor $h$ se reduce y Silverman sigue quedando a su derecha.

## Ejemplo

Se registran $n = 50$ tiempos de ensamble con $s = 4.0$ min y rango intercuartílico $\text{RIC} = 4.6$ min.

1. $\text{RIC}/1.34 = 3.43$; el mínimo entre 4.0 y 3.43 es 3.43.
2. $n^{-1/5} = 50^{-0.2} = 0.457$.
3. $h_S = 0.9 \times 3.43 \times 0.457 = 1.41$ min.
4. Con la regla de Scott: $1.06 \times 4.0 \times 0.457 = 1.94$ min, un ancho 37 % mayor.
5. Si se tuvieran $n = 1600$ tiempos con la misma dispersión, $h_S$ se dividiría entre $32^{0.2} = 2$: 0.71 min.

:::figura[Población normal: aquí el mejor ancho de la rejilla (0.99 min) queda a la derecha de Silverman (0.60 min) y de Scott (0.78 min), pero el error con Silverman sigue siendo pequeño, 0.0034.]{componente="SmoothingLab"}
```yaml
modo: ancho-de-banda
n: 100
forma: normal
```
:::

## Propiedades

- **Orden $n^{-1/5}$:** el ancho de banda óptimo decrece lentamente con el tamaño de muestra.
- **Compromiso sesgo y varianza:** el sesgo crece como $h^2$ y la varianza como $1/(nh)$.
- **El término robusto** $\text{RIC}/1.34$ evita que unos pocos valores extremos inflen $h$.
- **Suaviza de más en densidades multimodales:** $R(f'')$ es mayor que en la normal y el óptimo es más pequeño que el de la regla.
- **Alternativas guiadas por los datos:** la validación cruzada por mínimos cuadrados y el método de Sheather-Jones estiman $R(f'')$ o el error directamente.

:::figura[Población sesgada (gamma): el mínimo de la curva del error queda a la izquierda de la regla de Silverman.]{componente="SmoothingLab"}
```yaml
modo: ancho-de-banda
n: 150
forma: sesgada
```
:::

## Errores comunes

- **Usar el mismo $h$ para cualquier tamaño de muestra.** Debe disminuir como $n^{-1/5}$.
- **Tomar la regla como el ancho óptimo.** Es óptima solo para datos normales; con varias jorobas conviene un $h$ menor o un método basado en los datos.
- **Confundir $h$ con la desviación estándar de los datos.** Es la escala de cada núcleo, mucho menor que la dispersión total.

:::figura[Quinientas llamadas de la población bimodal: el mejor ancho de banda es menor que con 100 llamadas y la regla de Silverman sigue quedando a su derecha.]{componente="SmoothingLab"}
```yaml
modo: ancho-de-banda
n: 500
forma: bimodal
```
:::

## Conexiones

Es la decisión central de la [[estimacion-de-densidad-por-kernel]] y un caso concreto de la [[descomposicion-del-ecm-en-sesgo-y-varianza]]. El mismo problema aparece en la [[regresion-de-nadaraya-watson]] y en [[loess]], donde se elige el ancho de la ventana.

## Formulario

:::formula[Error cuadrático integrado medio aproximado]
$$
\text{ECIM}(h) \approx \frac{h^4}{4}\sigma_K^4 R(f'') + \frac{R(K)}{nh}
$$

- $h$: ancho de banda; $\sigma_K^2$: varianza del núcleo; $R(f'') = \int (f'')^2$: curvatura de la densidad; $R(K) = \int K^2$; $n$: tamaño de muestra.
:::

:::formula[Ancho de banda óptimo]
$$
h_{\text{ópt}} = \Big(\frac{R(K)}{\sigma_K^4 R(f'')}\Big)^{1/5} n^{-1/5}
$$

- $h_{\text{ópt}}$: valor que minimiza el ECIM aproximado.
:::

:::formula[Regla de Scott]
$$
h = 1.06\,s\,n^{-1/5}
$$

- $s$: desviación estándar muestral; vale para núcleo gaussiano y datos normales.
:::

:::formula[Regla de Silverman]
$$
h_S = 0.9\,\min\Big(s,\ \frac{\text{RIC}}{1.34}\Big)\,n^{-1/5}
$$

- $h_S$: ancho de banda de Silverman; $\text{RIC}$: rango intercuartílico muestral; $1.34$: rango intercuartílico de la normal estándar.
:::
