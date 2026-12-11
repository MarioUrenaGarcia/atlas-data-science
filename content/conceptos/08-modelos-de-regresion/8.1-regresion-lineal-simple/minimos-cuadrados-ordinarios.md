---
id: minimos-cuadrados-ordinarios
titulo: Mínimos cuadrados ordinarios
titulo_en: Ordinary least squares
alias:
  - MCO
  - OLS
  - mínimos cuadrados
modulo: 8
submodulo: '8.1'
orden: 2
nivel: basico
prerrequisitos:
  - recta-de-regresion
  - estimadores-de-minimos-cuadrados
  - maximos-y-minimos
relaciones:
  - tipo: relacionado
    id: residuos
etiquetas:
  - mínimos cuadrados
  - suma de cuadrados
  - estimación
  - residuos
  - optimización
resumen: >
  Método que elige los coeficientes de la recta minimizando la suma de los cuadrados de los residuos.
  Tiene solución exacta y es el punto de partida de casi toda la regresión.
formula: '(\hat{\beta}_0, \hat{\beta}_1) = \arg\min_{\beta_0, \beta_1} \sum_{i=1}^{n} (y_i - \beta_0 - \beta_1 x_i)^2'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: cuadrados
    nombres:
      x: distancia del viaje (km)
      y: tiempo del viaje (min)
    puntos: [[2, 14], [4, 19], [6, 27], [8, 31], [10, 38], [12, 41]]
    valores:
      ordenada: 20
      pendiente: 1
    casos:
      - nombre: 'Recta muy plana'
        descripcion: 'La recta 20 + 1 x deja residuos grandes en los extremos: suma de cuadrados 244.'
        valores: {ordenada: 20, pendiente: 1}
      - nombre: 'Recta del ejemplo'
        descripcion: 'La recta 8 + 3 x, cercana a la óptima, deja una suma de 12.'
        valores: {ordenada: 8, pendiente: 3}
      - nombre: 'Recta demasiado inclinada'
        descripcion: 'La recta 5 + 3.5 x se pasa de pendiente y deja 49.'
        valores: {ordenada: 5, pendiente: 3.5}
referencias:
  - clave: james-isl
    capitulo: '3.1'
  - clave: hastie-esl
    capitulo: '3.2'
publicado: true
---

## Intuición

Hay muchas rectas que pasan cerca de una nube de puntos. Para elegir una sola hace falta decidir qué significa "cerca". Mínimos cuadrados mide, para cada punto, la distancia vertical a la recta, la eleva al cuadrado y suma esos cuadrados. La mejor recta es la que deja la suma más pequeña.

Elevar al cuadrado tiene dos efectos. Primero, un punto arriba y otro abajo no se cancelan: ambos cuentan como error. Segundo, los errores grandes pesan mucho más que los pequeños: un punto a 4 unidades aporta 16, lo mismo que cuatro puntos a 2 unidades. Por eso la recta de mínimos cuadrados evita a toda costa dejar un punto muy lejos, y por eso también es sensible a los valores atípicos.

La gran ventaja del criterio es que la suma de cuadrados es una parábola en los coeficientes: tiene un único mínimo, que se encuentra igualando derivadas a cero y resolviendo dos ecuaciones lineales. No hace falta buscar por tanteo.

## Definición

:::definicion[Estimador de mínimos cuadrados ordinarios]
Dados pares $(x_1, y_1), \dots, (x_n, y_n)$, la suma de cuadrados de los residuos de la recta $\beta_0 + \beta_1 x$ es
$$
S(\beta_0, \beta_1) = \sum_{i=1}^{n} (y_i - \beta_0 - \beta_1 x_i)^2 .
$$
El estimador de mínimos cuadrados ordinarios es el par $(\hat{\beta}_0, \hat{\beta}_1)$ que la minimiza. Igualar a cero las derivadas parciales da las ecuaciones normales
$$
\sum_{i=1}^{n} (y_i - \beta_0 - \beta_1 x_i) = 0, \qquad \sum_{i=1}^{n} x_i (y_i - \beta_0 - \beta_1 x_i) = 0,
$$
cuya solución, si los $x_i$ no son todos iguales, es $\hat{\beta}_1 = S_{xy}/S_{xx}$ y $\hat{\beta}_0 = \bar{y} - \hat{\beta}_1 \bar{x}$.
:::

donde $S(\beta_0, \beta_1)$ es la suma de cuadrados para una recta candidata, $S_{xy} = \sum (x_i - \bar{x})(y_i - \bar{y})$, $S_{xx} = \sum (x_i - \bar{x})^2$ y $\bar{x}$, $\bar{y}$ son las medias.

El calificativo "ordinarios" distingue este caso, con todos los puntos de igual peso y errores no correlacionados, de los mínimos cuadrados ponderados y generalizados.

## Cómo usar la visualización

Los controles fijan una recta candidata, en naranja. Cada residuo, la distancia vertical de un punto a la recta, es el lado de un cuadrado sombreado, y el panel suma sus áreas. La recta punteada es la de mínimos cuadrados. La reproducción lleva la recta candidata, en línea recta en los coeficientes, hasta la de mínimos cuadrados, y la suma baja hasta su mínimo.

Mueve la pendiente y observa qué cuadrados crecen y cuáles se encogen. Reproduce y sigue la suma de cuadrados hasta 6.53. Prueba los tres casos y compara las sumas.

## Ejemplo

Distancia de seis viajes en kilómetros y tiempo en minutos:

| $x$ | 2 | 4 | 6 | 8 | 10 | 12 |
|---|---|---|---|---|---|---|
| $y$ | 14 | 19 | 27 | 31 | 38 | 41 |

1. Medias: $\bar{x} = 7$ y $\bar{y} = 170/6 \approx 28.33$.
2. $S_{xx} = 25 + 9 + 1 + 1 + 9 + 25 = 70$ y $S_{xy} = \sum x_i y_i - n\bar{x}\bar{y} = 1386 - 6 \cdot 7 \cdot 28.33 = 196$.
3. Pendiente $\hat{\beta}_1 = 196/70 = 2.8$ minutos por kilómetro; ordenada $\hat{\beta}_0 = 28.33 - 2.8 \cdot 7 \approx 8.73$ minutos.
4. Residuos: $-0.33, -0.93, 1.47, -0.13, 1.27, -1.33$; suma de cuadrados mínima $S(\hat{\beta}_0, \hat{\beta}_1) \approx 6.53$.
5. Cualquier otra recta da más: con pendiente 3 y ordenada 8, los residuos son $0, -1, 1, -1, 0, -3$ y la suma es 12.

:::figura[Recta del paso 5: 8 + 3x deja una suma de cuadrados de 12; la reproducción la lleva a la de mínimos cuadrados, con 6.53.]{componente="RegressionPlayground"}
```yaml
modo: cuadrados
nombres:
  x: distancia del viaje (km)
  y: tiempo del viaje (min)
puntos: [[2, 14], [4, 19], [6, 27], [8, 31], [10, 38], [12, 41]]
valores:
  ordenada: 8
  pendiente: 3
```
:::

## Propiedades

- **Solución única y cerrada:** $S$ es convexa en $(\beta_0, \beta_1)$; si $S_{xx} > 0$ tiene un único mínimo.
- **Insesgado:** si $\mathbb{E}[\varepsilon_i] = 0$, entonces $\mathbb{E}[\hat{\beta}_j] = \beta_j$.
- **Mejor estimador lineal insesgado:** con errores de varianza constante y no correlacionados, ningún otro estimador lineal insesgado tiene menor varianza (teorema de Gauss-Markov).
- **Máxima verosimilitud:** si además los errores son normales, coincide con el estimador de máxima verosimilitud.
- **Sensibilidad a atípicos:** como el error entra al cuadrado, un solo punto lejano puede mover mucho la recta.

:::figura[Un viaje atípico: un recorrido de 14 km que tardó solo 20 minutos baja la pendiente de mínimos cuadrados de 2.8 a cerca de 1.3 minutos por kilómetro.]{componente="RegressionPlayground"}
```yaml
modo: cuadrados
nombres:
  x: distancia del viaje (km)
  y: tiempo del viaje (min)
puntos: [[2, 14], [4, 19], [6, 27], [8, 31], [10, 38], [12, 41], [14, 20]]
valores:
  ordenada: 9
  pendiente: 2.8
```
:::

## Errores comunes

- **Minimizar distancias perpendiculares.** Mínimos cuadrados ordinarios usa distancias verticales; la recta de distancias perpendiculares es otra (mínimos cuadrados totales) y responde a otra pregunta.
- **Pensar que la suma de residuos mínima basta.** La suma simple de residuos vale cero para muchas rectas que pasan por $(\bar{x}, \bar{y})$; lo que se minimiza es la suma de cuadrados.

:::figura[Una recta por el centro: 14.33 + 2x pasa por el centro de los datos y sus residuos suman prácticamente cero, pero su suma de cuadrados es 51.33, contra 6.53 de la mejor.]{componente="RegressionPlayground"}
```yaml
modo: cuadrados
nombres:
  x: distancia del viaje (km)
  y: tiempo del viaje (min)
puntos: [[2, 14], [4, 19], [6, 27], [8, 31], [10, 38], [12, 41]]
valores:
  ordenada: 14.33
  pendiente: 2
```
:::
- **Creer que requiere normalidad.** Para obtener la recta y que sea insesgada no se necesita normalidad; se usa para la inferencia exacta con muestras pequeñas.
- **Olvidar el efecto de los atípicos.** Si hay errores grandes ocasionales, conviene un criterio robusto o revisar esos puntos.

## Conexiones

Produce la [[recta-de-regresion]] y aplica a la regresión el principio general de los [[estimadores-de-minimos-cuadrados]]. El mínimo se encuentra como en cualquier problema de [[maximos-y-minimos]] y, con varias variables, las condiciones de primer orden se escriben como ecuaciones normales en forma matricial. Lo que queda sin explicar son los [[residuos]].

## Formulario

:::formula[Criterio de mínimos cuadrados]
$$
S(\beta_0, \beta_1) = \sum_{i=1}^{n} (y_i - \beta_0 - \beta_1 x_i)^2
$$

- $S$: suma de cuadrados de los residuos; $\beta_0$, $\beta_1$: ordenada y pendiente candidatas; $x_i$, $y_i$: datos; $n$: número de pares.
:::

:::formula[Solución]
$$
\hat{\beta}_1 = \frac{S_{xy}}{S_{xx}}, \qquad \hat{\beta}_0 = \bar{y} - \hat{\beta}_1 \bar{x}
$$

- $S_{xy} = \sum (x_i - \bar{x})(y_i - \bar{y})$: suma de productos cruzados; $S_{xx} = \sum (x_i - \bar{x})^2$: suma de cuadrados de $x$; $\bar{x}$, $\bar{y}$: medias.
:::

:::formula[Ecuaciones normales]
$$
\sum_{i=1}^{n} \hat{e}_i = 0, \qquad \sum_{i=1}^{n} x_i \hat{e}_i = 0
$$

- $\hat{e}_i = y_i - \hat{\beta}_0 - \hat{\beta}_1 x_i$: residuo del punto $i$.
:::
