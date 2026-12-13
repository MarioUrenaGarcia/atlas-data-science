---
id: transformaciones-de-variables-en-regresion
titulo: Transformaciones de variables en regresión
titulo_en: Variable transformations in regression
alias:
  - modelo log-log
  - modelo log-lineal
  - transformación logarítmica en regresión
  - elasticidad
modulo: 8
submodulo: '8.2'
orden: 14
nivel: intermedio
prerrequisitos:
  - regresion-lineal-multiple-en-forma-matricial
  - transformacion-logaritmica-y-de-raiz
  - supuestos-del-modelo-lineal
etiquetas:
  - logaritmo
  - linealización
  - elasticidad
  - varianza no constante
  - regresión múltiple
resumen: >
  Aplicar logaritmos u otras funciones a la respuesta o a los predictores puede volver lineal una relación
  curva y estabilizar la varianza; cambia también la forma de interpretar los coeficientes.
formula: '\log y = \beta_0 + \beta_1 \log x + \varepsilon \;\Longleftrightarrow\; y = e^{\beta_0} x^{\beta_1} e^{\varepsilon}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: transformaciones
    transformacion: log-log
    nombres:
      x: empleados (decenas)
      y: gasto en tecnología (miles de pesos)
    valores:
      exponente: 1.5
      ruido: 0.25
    casos:
      - nombre: 'Ley de potencia'
        descripcion: 'El gasto crece como la potencia 1.5 del tamaño; en escala log-log es una recta con pendiente 1.5.'
        valores: {exponente: 1.5, ruido: 0.25}
      - nombre: 'Crecimiento proporcional'
        descripcion: 'Con exponente 1 el gasto es proporcional al tamaño y la pendiente log-log es 1.'
        valores: {exponente: 1, ruido: 0.25}
      - nombre: 'Rendimientos decrecientes'
        descripcion: 'Con exponente 0.5 el gasto crece cada vez más despacio.'
        valores: {exponente: 0.5, ruido: 0.25}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: angrist-pischke
publicado: true
---

## Intuición

El gasto en tecnología de las empresas crece con su tamaño, pero no en línea recta: una empresa diez veces más grande gasta más de diez veces más. Además, entre las empresas grandes las diferencias de gasto son de millones y entre las chicas de miles. En la escala original, la nube de puntos es curva y se abre como un abanico, dos violaciones de los supuestos del modelo lineal.

Si en lugar de las cantidades se usan sus logaritmos, la imagen cambia. Una relación de potencia $y = a\,x^b$ se vuelve una recta, $\log y = \log a + b \log x$, y un ruido que multiplica (por ejemplo, $\pm 20\,\%$) se vuelve un ruido que suma con la misma dispersión en todo el rango. La regresión lineal sobre los logaritmos cumple los supuestos que la original no cumplía.

El precio es la interpretación: la pendiente ya no dice cuántos pesos más por empleado, sino en qué porcentaje cambia el gasto cuando el tamaño cambia uno por ciento.

## Definición

Una **transformación de variables** sustituye la respuesta o un predictor por una función de ellos antes de ajustar el modelo lineal. Las más usadas son la logarítmica, la raíz cuadrada y la recíproca. Con el logaritmo natural, los modelos básicos son:

| Modelo | Ecuación | Interpretación de $\beta_1$ |
|---|---|---|
| Lineal | $y = \beta_0 + \beta_1 x$ | cambio en $y$ por unidad de $x$ |
| Log-lineal | $\log y = \beta_0 + \beta_1 x$ | $y$ se multiplica por $e^{\beta_1}$ por unidad de $x$ |
| Lineal-log | $y = \beta_0 + \beta_1 \log x$ | cambio en $y$ cuando $x$ se multiplica por $e$ |
| Log-log | $\log y = \beta_0 + \beta_1 \log x$ | elasticidad: % de cambio en $y$ por 1 % en $x$ |

donde $\beta_0$ es la ordenada en la escala transformada y $\beta_1$ la pendiente. El modelo log-log con error aditivo $\varepsilon$ equivale a

$$y = e^{\beta_0}\, x^{\beta_1}\, e^{\varepsilon},$$

una ley de potencia con error multiplicativo. Los supuestos del modelo lineal (linealidad, varianza constante, normalidad) se piden ahora a los datos transformados. El logaritmo requiere valores positivos.

## Cómo usar la visualización

Los puntos son 60 empresas generadas con $y = 2\,x^{b}\,e^{\varepsilon}$. El selector elige la transformación; la reproducción, tras el botón de reinicio, lleva los puntos desde la escala original a la transformada, y al final aparece la recta ajustada. El panel da la pendiente, la $R^2$ en la escala transformada y el cociente entre la dispersión de los residuos en la mitad derecha y en la izquierda: cerca de 1 indica varianza constante. Los controles fijan el exponente verdadero y el ruido.

Elige "sin transformar" y observa la curva y el abanico. Cambia a "logaritmo de x y de y" y comprueba que la pendiente recupera el exponente.

## Ejemplo

La tasa metabólica de tres mamíferos, en kcal por día, es 70, 560 y 1890 para masas de 1, 16 y 81 kg. Se ajusta el modelo log-log.

1. Logaritmos de la masa: $\log 1 = 0$, $\log 16 = 2.7726$, $\log 81 = 4.3944$.
2. Logaritmos de la tasa: $\log 70 = 4.2485$, $\log 560 = 6.3279$, $\log 1890 = 7.5443$.
3. Pendiente entre el primero y el segundo: $(6.3279 - 4.2485)/2.7726 = 0.75$; entre el segundo y el tercero, $(7.5443 - 6.3279)/(4.3944 - 2.7726) = 0.75$. Los tres puntos están sobre una recta: $b_1 = 0.75$ y $b_0 = 4.2485$.
4. En la escala original, $\hat{y} = e^{4.2485}\, x^{0.75} = 70\, x^{0.75}$.
5. Interpretación: si la masa aumenta 1 %, la tasa metabólica aumenta alrededor de 0.75 %; un animal 16 veces más pesado gasta $16^{0.75} = 8$ veces más energía.

:::figura[Sin transformar: la nube es curva y se abre; la dispersión de los residuos de la mitad derecha es 2.09 veces la de la izquierda, y la recta deja patrones.]{componente="RegressionPlayground"}
```yaml
modo: transformaciones
transformacion: ninguna
nombres:
  x: empleados (decenas)
  y: gasto en tecnología (miles de pesos)
valores:
  exponente: 1.5
  ruido: 0.25
```
:::

## Propiedades

- **Linealización de potencias y exponenciales:** $y = a x^b$ se vuelve lineal con log-log y $y = a e^{bx}$ con log-lineal.
- **Estabilización de la varianza:** si la desviación del error es proporcional a la media, el logaritmo de $y$ la vuelve constante.
- **Coeficientes como porcentajes:** en log-log, $\beta_1$ es una elasticidad; en log-lineal, $100(e^{\beta_1} - 1)$ es el cambio porcentual de $y$ por unidad de $x$.
- **Retransformación:** $e^{\hat{\beta}_0 + \hat{\beta}_1 \log x}$ estima la mediana de $y$, no la media; con error normal, la media es mayor por un factor $e^{\sigma^2/2}$.

:::figura[Solo el logaritmo de y: la nube de la ley de potencia queda todavía curva; la pendiente 0.158 ya no tiene la lectura de elasticidad y la recta no es el modelo correcto.]{componente="RegressionPlayground"}
```yaml
modo: transformaciones
transformacion: log-y
nombres:
  x: empleados (decenas)
  y: gasto en tecnología (miles de pesos)
valores:
  exponente: 1.5
  ruido: 0.25
```
:::

## Errores comunes

- **Comparar la $R^2$ entre escalas.** La $R^2$ de $\log y$ y la de $y$ miden variación de cantidades distintas; no se comparan directamente.
- **Retransformar sin corrección.** Exponenciar la predicción de $\log y$ da la mediana y subestima la media.
- **Tomar logaritmos de ceros o negativos.** El logaritmo no está definido; sumar una constante arbitraria cambia los resultados.
- **Transformar sin mirar los residuos.** La transformación se elige por lo que muestran los gráficos de residuos, no por costumbre.

:::figura[Mucho ruido en log-log: con desviación 0.6, la recta sigue estimando el exponente (pendiente 1.61), pero la R² baja a 0.74; transformar no quita el ruido.]{componente="RegressionPlayground"}
```yaml
modo: transformaciones
transformacion: log-log
nombres:
  x: empleados (decenas)
  y: gasto en tecnología (miles de pesos)
valores:
  exponente: 1.5
  ruido: 0.6
```
:::

## Conexiones

Las transformaciones aplican la [[transformacion-logaritmica-y-de-raiz]] para que se cumplan los [[supuestos-del-modelo-lineal]], en particular la linealidad y la varianza constante, cuya violación se llama heterocedasticidad. Son una alternativa a la [[regresion-polinomial]] y a los [[splines-de-regresion]] para capturar curvatura. Los modelos lineales generalizados, más adelante, modelan la media en otra escala sin transformar los datos.

## Formulario

:::formula[Modelo log-log]
$$
\log y_i = \beta_0 + \beta_1 \log x_i + \varepsilon_i
$$

- $y_i, x_i$: respuesta y predictor positivos de la observación $i$.
- $\log$: logaritmo natural.
- $\beta_0$: ordenada en la escala logarítmica.
- $\beta_1$: elasticidad de $y$ respecto a $x$.
- $\varepsilon_i$: error aditivo en la escala logarítmica.
:::

:::formula[Ley de potencia equivalente]
$$
y = e^{\beta_0}\, x^{\beta_1}\, e^{\varepsilon}
$$

- $e^{\beta_0}$: constante multiplicativa.
- $x^{\beta_1}$: potencia del predictor.
- $e^{\varepsilon}$: error multiplicativo.
:::

:::formula[Cambio porcentual en el modelo log-lineal]
$$
100\,(e^{\beta_1} - 1)\,\%
$$

- $\beta_1$: pendiente del modelo $\log y = \beta_0 + \beta_1 x$.
- El resultado es el cambio porcentual de $y$ cuando $x$ aumenta una unidad.
:::

:::formula[Media en la escala original con error normal]
$$
\mathbb{E}[y \mid x] = e^{\beta_0 + \beta_1 \log x}\, e^{\sigma^2/2}
$$

- $\mathbb{E}[y \mid x]$: media de la respuesta para el valor $x$.
- $\sigma^2$: varianza del error en la escala logarítmica.
:::
