---
id: supuestos-del-modelo-lineal
titulo: Supuestos del modelo lineal
titulo_en: Assumptions of the linear model
alias:
  - supuestos de la regresión
  - LINE
  - supuestos de Gauss-Markov
modulo: 8
submodulo: '8.1'
orden: 10
nivel: basico
prerrequisitos:
  - inferencia-sobre-los-coeficientes
relaciones:
  - tipo: relacionado
    id: bandas-de-confianza-y-de-prediccion-de-la-recta
etiquetas:
  - supuestos
  - linealidad
  - varianza constante
  - normalidad
  - independencia
resumen: >
  El modelo lineal supone una relación lineal, errores independientes, de varianza constante y, para la
  inferencia exacta, normales. Cada supuesto deja una huella distinta en los residuos cuando falla.
formula: 'Y_i = \beta_0 + \beta_1 x_i + \varepsilon_i, \qquad \varepsilon_i \overset{\text{iid}}{\sim} \mathcal{N}(0, \sigma^2)'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: supuestos
    violacion: ninguna
    semilla: 4
    nombres:
      x: superficie (decenas de m²)
      y: consumo eléctrico mensual (cientos de kWh)
    valores:
      intensidad: 2
      n: 80
    casos:
      - nombre: 'Ochenta casas'
        descripcion: 'Con los supuestos cumplidos, los residuos forman una banda horizontal y los puntos del gráfico de cuantiles siguen la diagonal.'
        valores: {intensidad: 2, n: 80}
      - nombre: 'Violación leve'
        descripcion: 'Con intensidad 0.5, la violación elegida en el selector apenas se nota en las gráficas.'
        valores: {intensidad: 0.5, n: 80}
      - nombre: 'Pocas casas'
        descripcion: 'Con 20 casas los patrones son difíciles de distinguir del azar, aun con violaciones fuertes.'
        valores: {intensidad: 2, n: 20}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: hastie-esl
publicado: true
---

## Intuición

Ajustar una recta siempre es posible: mínimos cuadrados da una respuesta para cualquier nube de puntos. Lo que no siempre es válido es lo que se concluye de ella. Los errores estándar, los valores p y las bandas se calculan suponiendo que los datos se generaron de cierta manera. Si esos supuestos fallan, los números siguen apareciendo, pero dejan de significar lo que dicen.

Los supuestos son cuatro y se recuerdan por sus iniciales: la relación es **lineal**; los errores son **independientes**; su varianza es constante, la misma para cualquier $x$; y son **normales**. El primero importa para que la recta describa la tendencia; los dos siguientes, para que los errores estándar sean correctos; la normalidad, para que la inferencia sea exacta con pocos datos.

Los errores no se observan, pero los residuos sí, y cada supuesto roto deja una marca reconocible en ellos: una curva, un embudo, rachas del mismo signo o puntos muy alejados.

## Definición

:::definicion[Modelo lineal normal]
El modelo de regresión lineal simple supone que
$$
Y_i = \beta_0 + \beta_1 x_i + \varepsilon_i, \qquad i = 1, \dots, n,
$$
con:

1. **Linealidad:** $\mathbb{E}[\varepsilon_i] = 0$, es decir, $\mathbb{E}[Y_i] = \beta_0 + \beta_1 x_i$.
2. **Independencia:** los $\varepsilon_i$ son independientes entre sí.
3. **Homocedasticidad:** $\operatorname{Var}(\varepsilon_i) = \sigma^2$ para todo $i$.
4. **Normalidad:** $\varepsilon_i \sim \mathcal{N}(0, \sigma^2)$.
:::

donde $Y_i$ es la respuesta, $x_i$ la variable explicativa tratada como fija, $\beta_0$ y $\beta_1$ los coeficientes verdaderos, $\varepsilon_i$ el error y $\sigma^2$ su varianza.

Los supuestos 1 a 3 bastan para que mínimos cuadrados sea insesgado y el mejor estimador lineal insesgado; el 4 da la distribución t exacta de los estadísticos.

## Cómo usar la visualización

El selector elige el supuesto que rompen los datos y el control, la intensidad. Arriba están las casas y la recta ajustada; en medio, los residuos estandarizados en el orden de la superficie, unidos por una línea tenue que deja ver las rachas; abajo, el gráfico de cuantiles normales, cuyos puntos siguen la diagonal si los errores son normales. El panel da el valor p de Breusch-Pagan y el estadístico de Durbin-Watson. La reproducción, tras el botón de reinicio, agrega las casas en orden.

Recorre las violaciones del selector y busca la huella de cada una. Sube la intensidad de la varianza creciente y mira el valor p. Con errores correlacionados, sigue las rachas y el estadístico de Durbin-Watson.

## Ejemplo

Se revisan cuatro conjuntos de 80 casas con su consumo eléctrico contra su superficie.

1. Sin violaciones: los residuos forman una banda horizontal, la prueba de Breusch-Pagan da un valor p grande, Durbin-Watson ronda 2 y el gráfico de cuantiles sigue la diagonal.
2. Relación curva: los residuos son positivos en los extremos y negativos en medio, una sonrisa; la recta no es la forma correcta.
3. Varianza que crece con la superficie: los residuos se abren en embudo y Breusch-Pagan da un valor p muy pequeño.
4. Errores correlacionados, por ejemplo casas medidas en orden por calle: aparecen rachas largas del mismo signo y Durbin-Watson baja de 2.
5. Errores de colas pesadas: unos pocos residuos estandarizados pasan de 4 y el gráfico de cuantiles se separa de la diagonal en los extremos.

:::figura[Relación curva, paso 2: los residuos dibujan una sonrisa, en promedio cerca de 1.2 en el primer tercio, -2.3 en el segundo y 1.0 en el último.]{componente="RegressionPlayground"}
```yaml
modo: supuestos
violacion: curvatura
nombres:
  x: superficie (decenas de m²)
  y: consumo eléctrico mensual (cientos de kWh)
valores:
  intensidad: 2
  n: 80
```
:::

:::figura[Varianza creciente, paso 3: los residuos se abren en embudo y el valor p de Breusch-Pagan es menor que 0.0001.]{componente="RegressionPlayground"}
```yaml
modo: supuestos
violacion: heterocedasticidad
nombres:
  x: superficie (decenas de m²)
  y: consumo eléctrico mensual (cientos de kWh)
valores:
  intensidad: 2
  n: 80
```
:::

## Propiedades

- **Linealidad, la más importante:** si falla, la pendiente estima algo distinto de lo que se cree; ningún error estándar lo arregla.
- **Varianza no constante:** los coeficientes siguen siendo insesgados, pero sus errores estándar usuales son incorrectos; se corrigen con errores robustos o mínimos cuadrados ponderados.
- **Dependencia:** con correlación positiva, los errores estándar usuales son demasiado pequeños.

:::figura[Errores correlacionados: los residuos forman rachas largas del mismo signo y el estadístico de Durbin-Watson baja a 0.98.]{componente="RegressionPlayground"}
```yaml
modo: supuestos
violacion: dependencia
nombres:
  x: superficie (decenas de m²)
  y: consumo eléctrico mensual (cientos de kWh)
valores:
  intensidad: 2
  n: 80
```
:::
- **Normalidad:** con muestras grandes, el teorema central del límite hace aproximadamente válidos los intervalos aunque los errores no sean normales.
- **x fija o exógena:** si $x$ se mide con error, la pendiente se atenúa hacia cero.

## Errores comunes

- **Exigir que y sea normal.** El supuesto es sobre los errores, condicionales a $x$; la distribución marginal de $y$ puede ser cualquiera.
- **Juzgar con pruebas en vez de con gráficas.** Con muchos datos, una prueba detecta desviaciones irrelevantes; con pocos, no detecta las graves.
- **Revisar solo la R cuadrada.** Una R cuadrada alta no dice nada sobre los supuestos.
- **Creer que la normalidad es el supuesto más grave.** La linealidad y la independencia suelen importar mucho más.

:::figura[Colas pesadas: dos residuos estandarizados pasan de 4, el mayor cerca de 7.5, y el gráfico de cuantiles se aparta de la diagonal solo en los extremos; Breusch-Pagan y Durbin-Watson no muestran nada.]{componente="RegressionPlayground"}
```yaml
modo: supuestos
violacion: colas-pesadas
semilla: 3
nombres:
  x: superficie (decenas de m²)
  y: consumo eléctrico mensual (cientos de kWh)
valores:
  intensidad: 2
  n: 80
```
:::

## Conexiones

Se revisan con los [[residuos]] y determinan la validez de la [[inferencia-sobre-los-coeficientes]] y de las [[bandas-de-confianza-y-de-prediccion-de-la-recta]]. La normalidad aproximada con muchos datos viene del [[teorema-central-del-limite]].

## Formulario

:::formula[Modelo]
$$
Y_i = \beta_0 + \beta_1 x_i + \varepsilon_i
$$

- $Y_i$: respuesta; $x_i$: variable explicativa; $\beta_0$, $\beta_1$: coeficientes verdaderos; $\varepsilon_i$: error.
:::

:::formula[Supuestos de los errores]
$$
\varepsilon_i \overset{\text{iid}}{\sim} \mathcal{N}(0, \sigma^2)
$$

- iid: independientes e idénticamente distribuidos; $\sigma^2$: varianza común; $\mathcal{N}$: distribución normal.
:::

:::formula[Estadístico de Durbin-Watson]
$$
\text{DW} = \frac{\sum_{i=2}^{n} (e_i - e_{i-1})^2}{\sum_{i=1}^{n} e_i^2}
$$

- $e_i$: residuos en el orden de recolección; cerca de 2 sin autocorrelación, menor con correlación positiva.
:::
