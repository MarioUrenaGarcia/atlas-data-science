---
id: bandas-de-confianza-y-de-prediccion-de-la-recta
titulo: Bandas de confianza y de predicción de la recta
titulo_en: Confidence and prediction bands
alias:
  - intervalo de confianza de la media
  - intervalo de predicción
  - bandas de la regresión
modulo: 8
submodulo: '8.1'
orden: 8
nivel: basico
prerrequisitos:
  - inferencia-sobre-los-coeficientes
relaciones:
  - tipo: contrasta
    id: inferencia-sobre-los-coeficientes
etiquetas:
  - intervalo de confianza
  - intervalo de predicción
  - incertidumbre
  - extrapolación
  - regresión lineal
resumen: >
  La banda de confianza rodea la respuesta media estimada en cada x; la de predicción, más ancha, rodea el
  valor de una observación nueva. Ambas se ensanchan al alejarse del centro de los datos.
formula: '\hat{y}_0 \pm t_{1-\alpha/2,\,n-2}\, s\sqrt{\frac{1}{n} + \frac{(x_0 - \bar{x})^2}{S_{xx}}}, \qquad \hat{y}_0 \pm t_{1-\alpha/2,\,n-2}\, s\sqrt{1 + \frac{1}{n} + \frac{(x_0 - \bar{x})^2}{S_{xx}}}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: bandas
    nombres:
      x: antigüedad del auto (años)
      y: gasto anual de mantenimiento (miles de pesos)
    valores:
      n: 15
      ruido: 1.5
      nivel: 0.95
      consulta: 5
    casos:
      - nombre: 'Autos de 5 años'
        descripcion: 'En el centro de los datos las dos bandas son angostas: más o menos 0.64 para la media y 2.58 para un auto.'
        valores: {n: 15, ruido: 1.5, nivel: 0.95, consulta: 5}
      - nombre: 'Autos de 10 años'
        descripcion: 'En el extremo de los datos ambas bandas se ensanchan.'
        valores: {n: 15, ruido: 1.5, nivel: 0.95, consulta: 10}
      - nombre: 'Nivel de 80 %'
        descripcion: 'Con un nivel menor las bandas se angostan y más observaciones nuevas quedan fuera.'
        valores: {n: 15, ruido: 1.5, nivel: 0.8, consulta: 5}
referencias:
  - clave: james-isl
    capitulo: '3.2'
  - clave: degroot
publicado: true
---

## Intuición

Una aseguradora ajusta una recta del gasto anual de mantenimiento contra la antigüedad de los autos. Le interesan dos preguntas distintas. Una es cuánto gastan en promedio los autos de 5 años: es la altura de la recta en 5, y su incertidumbre viene solo de no conocer la recta exacta. La otra es cuánto gastará un auto concreto de 5 años: aunque se conociera la recta perfecta, ese auto tendría su propio ruido alrededor del promedio.

La **banda de confianza** responde la primera pregunta y la **banda de predicción** la segunda. Por eso la de predicción es siempre más ancha: suma la incertidumbre de la recta y la variación de una observación individual. Con muchos datos, la banda de confianza se angosta hasta casi desaparecer, pero la de predicción no baja del ruido propio de cada auto.

Las dos se abren como una trompeta lejos de la antigüedad promedio: un error pequeño en la pendiente cuenta poco cerca del centro y mucho en los extremos. Fuera del rango de los datos, además, nada garantiza que la recta siga valiendo.

## Definición

:::definicion[Bandas de la recta de regresión]
En el modelo lineal con errores $\mathcal{N}(0, \sigma^2)$ independientes, para un valor $x_0$ con $\hat{y}_0 = \hat{\beta}_0 + \hat{\beta}_1 x_0$:

- Intervalo de confianza de nivel $1 - \alpha$ para la media $\mathbb{E}[Y \mid x_0]$:
$$
\hat{y}_0 \pm t_{1-\alpha/2,\,n-2}\; s\sqrt{\frac{1}{n} + \frac{(x_0 - \bar{x})^2}{S_{xx}}}.
$$
- Intervalo de predicción para una observación nueva $Y_0$ en $x_0$:
$$
\hat{y}_0 \pm t_{1-\alpha/2,\,n-2}\; s\sqrt{1 + \frac{1}{n} + \frac{(x_0 - \bar{x})^2}{S_{xx}}}.
$$

Al unir los intervalos para cada $x_0$ se obtienen las dos bandas.
:::

donde $s$ es la desviación residual, $n$ el número de observaciones, $\bar{x}$ la media de $x$, $S_{xx} = \sum (x_i - \bar{x})^2$ y $t_{1-\alpha/2,\,n-2}$ el cuantil de la t de Student con $n - 2$ grados de libertad.

El 1 adicional de la predicción es la varianza de la observación nueva, en unidades de $\sigma^2$. Estas bandas son puntuales: cada intervalo tiene su nivel por separado; una banda que cubra toda la recta a la vez con 95 % (de Working y Hotelling) es más ancha.

## Cómo usar la visualización

La recta ajustada sale de los autos del ajuste, los puntos más grandes. La banda interior, naranja, es la de confianza de la media; la exterior, azul, la de predicción de un auto. A la derecha de los 10 años, la zona sombreada indica que ya no hay datos. La barra vertical lee las dos bandas en el valor $x_0$ del control. La reproducción agrega autos nuevos del mismo proceso, en verde, y el panel cuenta cuántos caen dentro de la banda de predicción; el botón agrega 50 de golpe.

Agrega autos nuevos y compara la fracción dentro de la banda de predicción con el nivel. Sube el número de autos del ajuste y observa cuál banda se angosta. Lleva $x_0$ a la zona sin datos.

## Ejemplo

Con las ventas de helado ($n = 5$, $s = \sqrt{30} \approx 5.48$, $\bar{x} = 24$, $S_{xx} = 90$, $t_{0.975,3} \approx 3.18$):

1. En $x_0 = 25$: $\hat{y}_0 = 178$ helados.
2. Media: $3.18 \cdot 5.48\sqrt{1/5 + 1/90} \approx 8.0$, intervalo $[170,\ 186]$.
3. Observación nueva: $3.18 \cdot 5.48\sqrt{1 + 1/5 + 1/90} \approx 19.2$, intervalo $[158.8,\ 197.2]$.
4. En el centro, $x_0 = 24$: semianchos 7.8 y 19.1. En el extremo, $x_0 = 30$: 13.5 y 22.0.
5. En $x_0 = 35$, fuera de los datos, la media se predice con $\pm 21.7$, casi tres veces lo del centro, y eso suponiendo que la recta siga valiendo.

:::figura[Pocos datos, como en el ejemplo: con 5 autos y $x_0$ en 10 años, el extremo, los semianchos son 2.25 para la media y 3.67 para un auto, contra 1.30 y 3.17 en 5 años.]{componente="RegressionPlayground"}
```yaml
modo: bandas
nombres:
  x: antigüedad del auto (años)
  y: gasto anual de mantenimiento (miles de pesos)
valores:
  n: 5
  ruido: 1.5
  nivel: 0.95
  consulta: 10
```
:::

## Propiedades

- **Mínimo en el centro:** ambas son más angostas en $x_0 = \bar{x}$.
- **La de predicción es más ancha:** su semiancho al cuadrado excede al de confianza en $t^2 s^2$.
- **Con más datos:** la banda de confianza tiende a cero y la de predicción a $\pm z_{1-\alpha/2}\,\sigma$.

:::figura[Muchos datos: con 200 autos, en 5 años la banda de confianza mide más o menos 0.20, pero la de predicción sigue en 2.89, cerca de 1.96 por 1.5 = 2.94.]{componente="RegressionPlayground"}
```yaml
modo: bandas
nombres:
  x: antigüedad del auto (años)
  y: gasto anual de mantenimiento (miles de pesos)
valores:
  n: 200
  ruido: 1.5
  nivel: 0.95
  consulta: 5
```
:::
- **Cobertura:** de muchas observaciones nuevas, cerca de la fracción $1 - \alpha$ cae dentro de la banda de predicción, si el modelo es correcto.
- **Sensibles a los supuestos:** la de predicción depende de la normalidad y de la varianza constante de los errores.

## Errores comunes

- **Usar la banda de confianza para predecir un caso.** Subestima la incertidumbre: la mayoría de las observaciones nuevas caen fuera de ella.
- **Extrapolar con confianza.** Las bandas solo miden la incertidumbre de los coeficientes; si la relación cambia fuera de los datos, son engañosas.

:::figura[Fuera de los datos: en 13 años, en la zona sombreada, la banda de la media mide más o menos 2.69, casi el triple que en 5 años, y supone que la recta sigue igual.]{componente="RegressionPlayground"}
```yaml
modo: bandas
nombres:
  x: antigüedad del auto (años)
  y: gasto anual de mantenimiento (miles de pesos)
valores:
  n: 15
  ruido: 1.5
  nivel: 0.95
  consulta: 13
```
:::
- **Leerlas como bandas simultáneas.** Cada intervalo es válido en su $x_0$; no garantizan cubrir toda la recta a la vez.
- **Ignorar la heterocedasticidad.** Si la variación crece con $x$, una banda de ancho uniforme es demasiado ancha en un extremo y angosta en el otro.

## Conexiones

Extienden la [[inferencia-sobre-los-coeficientes]] a la altura de la recta y a observaciones nuevas, usando la [[distribucion-t-de-student]] y la desviación de los [[residuos]].

## Formulario

:::formula[Banda de confianza de la media]
$$
\hat{y}_0 \pm t_{1-\alpha/2,\,n-2}\; s\sqrt{\frac{1}{n} + \frac{(x_0 - \bar{x})^2}{S_{xx}}}
$$

- $\hat{y}_0$: altura de la recta en $x_0$; $s$: desviación residual; $n$: observaciones; $\bar{x}$: media de $x$; $S_{xx}$: suma de cuadrados de $x$; $t_{1-\alpha/2,\,n-2}$: cuantil t; $1 - \alpha$: nivel.
:::

:::formula[Banda de predicción]
$$
\hat{y}_0 \pm t_{1-\alpha/2,\,n-2}\; s\sqrt{1 + \frac{1}{n} + \frac{(x_0 - \bar{x})^2}{S_{xx}}}
$$

- El 1 añade la variación de la observación nueva.
:::

:::formula[Límite con muchos datos]
$$
\text{semiancho de predicción} \to z_{1-\alpha/2}\,\sigma
$$

- $z_{1-\alpha/2}$: cuantil normal estándar; $\sigma$: desviación del error.
:::
