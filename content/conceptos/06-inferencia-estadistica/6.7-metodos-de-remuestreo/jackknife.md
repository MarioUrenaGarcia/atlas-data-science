---
id: jackknife
titulo: Jackknife
titulo_en: Jackknife
alias:
  - navaja de Quenouille-Tukey
  - estimación dejando uno fuera
modulo: 6
submodulo: '6.7'
orden: 7
nivel: intermedio
prerrequisitos:
  - sesgo-de-un-estimador
  - error-estandar
etiquetas:
  - inferencia
  - remuestreo
  - sesgo
  - error estándar
resumen: >
  Recalcula el estimador n veces, cada una sin una observación. Con esos n valores estima el sesgo y
  el error estándar del estimador; es determinista y funciona bien con estadísticos suaves.
formula: '\widehat{\operatorname{ee}}_{\text{jack}} = \sqrt{\frac{n-1}{n}\sum_{i=1}^{n}\big(\hat{\theta}_{(i)} - \bar{\theta}_{(\cdot)}\big)^2}'
visualizacion:
  componente: ResamplingViz
  parametros:
    modo: jackknife
    n: 10
    estadistico: varianza
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Para saber qué tan estable es un estimador, se puede ver cuánto cambia cuando falta un dato. Con 10 hogares, se calcula el estadístico 10 veces, cada vez sin un hogar distinto. Si los 10 resultados son casi iguales, el estimador es estable; si quitar un hogar lo mueve mucho, es inestable.

Como cada uno de esos cálculos comparte casi todos los datos con los demás, sus diferencias son mucho más pequeñas que las que habría entre muestras independientes; el jackknife las amplifica con un factor que depende de $n$. Además, si el estimador tiene un sesgo de orden $1/n$, el promedio de los valores sin un dato tiene un sesgo un poco mayor, y comparando ambos se estima y se corrige. Para la varianza que divide entre $n$, la corrección del jackknife da exactamente la varianza muestral que divide entre $n - 1$.

## Definición

:::definicion[Jackknife]
Sea $\hat{\theta} = T(X_1, \dots, X_n)$ y $\hat{\theta}_{(i)} = T(X_1, \dots, X_{i-1}, X_{i+1}, \dots, X_n)$ el estimador sin la observación $i$, con promedio $\bar{\theta}_{(\cdot)} = \frac{1}{n}\sum_i \hat{\theta}_{(i)}$. El jackknife estima
$$
\widehat{\text{sesgo}} = (n - 1)\big(\bar{\theta}_{(\cdot)} - \hat{\theta}\big),\qquad
\widehat{\operatorname{ee}}_{\text{jack}} = \sqrt{\frac{n-1}{n}\sum_{i=1}^{n}\big(\hat{\theta}_{(i)} - \bar{\theta}_{(\cdot)}\big)^2},
$$
y el estimador corregido es $\tilde{\theta} = \hat{\theta} - \widehat{\text{sesgo}} = n\hat{\theta} - (n - 1)\bar{\theta}_{(\cdot)}$.
:::

:::nota[Qué significa cada símbolo]
- $X_i$: observación; $n$: tamaño de muestra; $T$: regla del estimador; $\hat{\theta}$: estimación con todos los datos.
- $\hat{\theta}_{(i)}$: estimación sin la observación $i$; $\bar{\theta}_{(\cdot)}$: promedio de los $n$ valores sin un dato.
- $\widehat{\text{sesgo}}$: sesgo estimado; $\widehat{\operatorname{ee}}_{\text{jack}}$: error estándar jackknife; $\tilde{\theta}$: estimador corregido.
:::

## Cómo usar la visualización

Arriba están los consumos (m³) de los hogares; en cada paso uno se atenúa y se recalcula el estadístico sin él. Cada resultado se agrega como punto en la recta de abajo, donde la línea ámbar es la estimación con todos. Al final aparecen el promedio de los valores sin un hogar (línea punteada), el sesgo estimado, la estimación corregida y los errores estándar jackknife y bootstrap.

Experimentos sugeridos:

1. Con la varianza que divide entre $n$, comprobar que la estimación corregida coincide con la varianza muestral usual.
2. Activar el hogar con fuga de 90 m³ y ver cuánto se separa el punto que lo deja fuera.
3. Cambiar a la mediana con un número par de hogares: los valores sin un dato toman solo dos valores y el error estándar jackknife no es fiable.

## Ejemplo

Consumos de 4 hogares: 6, 10, 14, 30 m³. Estimador: la varianza que divide entre $n$, $\hat{\theta} = \frac{1}{4}\sum(x_i - 15)^2 = \frac{81 + 25 + 1 + 225}{4} = 83$.

1. Sin 6: media 18, varianza $\frac{64 + 16 + 144}{3} = 74.67$. Sin 10: media 16.67, $\frac{113.8 + 7.1 + 177.8}{3} = 99.56$. Sin 14: media 15.33, $\frac{87.1 + 28.4 + 215.1}{3} = 110.22$. Sin 30: media 10, $\frac{16 + 0 + 16}{3} = 10.67$.
2. Promedio: $\bar{\theta}_{(\cdot)} = (74.67 + 99.56 + 110.22 + 10.67)/4 = 73.78$.
3. Sesgo: $3 \times (73.78 - 83) = -27.67$; corregido: $83 + 27.67 = 110.67$, que es la varianza muestral con denominador 3: $332/3 = 110.67$.

:::figura[Varianza que divide entre n con un hogar de 90 m³: el valor que lo deja fuera cae muy lejos de los demás y domina el error estándar jackknife.]{componente="ResamplingViz"}
```yaml
modo: jackknife
n: 10
estadistico: varianza
atipico: true
```
:::

## Propiedades

- **Elimina el sesgo de orden $1/n$:** si $\mathbb{E}[\hat{\theta}] = \theta + a/n + O(n^{-2})$, el corregido tiene sesgo $O(n^{-2})$.
- **Para la media,** $\widehat{\operatorname{ee}}_{\text{jack}} = s/\sqrt{n}$ exactamente, y el sesgo estimado es 0.
- **Determinista y barato:** solo $n$ cálculos, sin aleatoriedad.
- **Falla con estadísticos no suaves,** como la mediana o los cuantiles: el error estándar jackknife no es consistente.
- **Aproximación lineal del bootstrap:** para estadísticos suaves ambos dan errores estándar parecidos; el bootstrap también funciona con los no suaves centrales.

:::figura[La mediana de 10 hogares: al quitar un dato la mediana solo puede tomar dos valores, los puntos se apilan en dos columnas y el error estándar jackknife difiere del bootstrap.]{componente="ResamplingViz"}
```yaml
modo: jackknife
n: 10
estadistico: mediana
```
:::

## Errores comunes

- **Olvidar el factor $(n - 1)/n$.** Sin él, el error estándar se subestima por un factor cercano a $n$.
- **Usarlo para la mediana.** Su error estándar no converge al verdadero.
- **Corregir el sesgo siempre.** La corrección puede aumentar la varianza; con estimadores casi insesgados no conviene.

:::figura[Media de 12 hogares: los valores sin un dato forman una nube simétrica alrededor de la media y el error estándar jackknife coincide con s/√n.]{componente="ResamplingViz"}
```yaml
modo: jackknife
n: 12
estadistico: media
```
:::

## Conexiones

Estima el [[sesgo-de-un-estimador]] y su [[error-estandar]] sin fórmulas, como el [[bootstrap-no-parametrico]]. Calcula la aceleración del [[intervalo-bootstrap-bca]].

## Formulario

:::formula[Valores sin un dato]
$$
\hat{\theta}_{(i)} = T(X_1, \dots, X_{i-1}, X_{i+1}, \dots, X_n),\qquad \bar{\theta}_{(\cdot)} = \frac{1}{n}\sum_{i=1}^{n}\hat{\theta}_{(i)}
$$

- $\hat{\theta}_{(i)}$: estimación sin la observación $i$; $T$: regla del estimador; $\bar{\theta}_{(\cdot)}$: promedio de los $n$ valores.
:::

:::formula[Sesgo jackknife y estimador corregido]
$$
\widehat{\text{sesgo}} = (n-1)\big(\bar{\theta}_{(\cdot)} - \hat{\theta}\big),\qquad \tilde{\theta} = n\hat{\theta} - (n-1)\bar{\theta}_{(\cdot)}
$$

- $\hat{\theta}$: estimación con todos los datos; $\tilde{\theta}$: estimación con el sesgo corregido; $n$: tamaño de muestra.
:::

:::formula[Error estándar jackknife]
$$
\widehat{\operatorname{ee}}_{\text{jack}} = \sqrt{\frac{n-1}{n}\sum_{i=1}^{n}\big(\hat{\theta}_{(i)} - \bar{\theta}_{(\cdot)}\big)^2}
$$

- $\widehat{\operatorname{ee}}_{\text{jack}}$: error estándar estimado; el factor $(n-1)/n$ compensa que los $\hat{\theta}_{(i)}$ comparten casi todos los datos.
:::
