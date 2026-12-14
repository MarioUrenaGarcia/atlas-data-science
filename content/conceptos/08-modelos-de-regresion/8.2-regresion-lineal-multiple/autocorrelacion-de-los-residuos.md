---
id: autocorrelacion-de-los-residuos
titulo: Autocorrelación de los residuos
titulo_en: Residual autocorrelation
alias:
  - correlación serial
  - autocorrelación de los errores
  - errores correlacionados en el tiempo
modulo: 8
submodulo: '8.2'
orden: 21
nivel: intermedio
prerrequisitos:
  - supuestos-del-modelo-lineal
  - correlacion-de-pearson
etiquetas:
  - correlación serial
  - series de tiempo
  - diagnóstico
  - residuos
  - errores estándar
resumen: >
  Ocurre cuando el error de una observación está correlacionado con el de la anterior, típico en datos
  ordenados en el tiempo; no sesga los coeficientes, pero invalida sus errores estándar usuales.
formula: 'r_1 = \frac{\sum_{t=2}^{n} e_t e_{t-1}}{\sum_{t=1}^{n} e_t^2}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: autocorrelacion
    nombres:
      x: mes
      y: residuo (toneladas)
    valores:
      rho: 0.7
      n: 60
    casos:
      - nombre: 'Rachas largas'
        descripcion: 'Con autocorrelación 0.7 los residuos pasan varios meses seguidos por encima o por debajo de la recta.'
        valores: {rho: 0.7, n: 60}
      - nombre: 'Sin autocorrelación'
        descripcion: 'Con autocorrelación 0 los signos cambian sin patrón y la nube del rezago es redonda.'
        valores: {rho: 0, n: 60}
      - nombre: 'Zigzag'
        descripcion: 'Con autocorrelación -0.7 los residuos alternan de signo casi cada mes.'
        valores: {rho: -0.7, n: 60}
referencias:
  - clave: shumway-stoffer
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Una planta registra cada mes su producción y la ajusta con una recta de tendencia. Un mes con una máquina descompuesta deja la producción por debajo de la recta, y como la reparación tarda, el mes siguiente probablemente también quede por debajo. Los errores no son independientes: el de un mes se parece al del anterior. Eso es la **autocorrelación** de los errores, también llamada correlación serial.

En la gráfica de residuos contra el tiempo se ve como rachas: varios meses seguidos arriba de la recta, luego varios abajo. Con autocorrelación negativa pasa lo contrario: un mes alto suele seguirse de uno bajo, en zigzag.

Mínimos cuadrados no se entera del orden de los datos: la recta sigue siendo insesgada. Pero cada observación nueva aporta menos información de la que parece, porque repite en parte la anterior. Las fórmulas usuales cuentan cada mes como información independiente y dan errores estándar demasiado chicos con autocorrelación positiva.

## Definición

En el modelo $y_t = \mathbf{x}_t^\top\boldsymbol{\beta} + \varepsilon_t$, con $t = 1, \dots, n$ el orden temporal, los errores tienen **autocorrelación de primer orden** si $\operatorname{Corr}(\varepsilon_t, \varepsilon_{t-1}) = \rho \neq 0$. El modelo más usado es el autorregresivo de orden 1:

$$\varepsilon_t = \rho\,\varepsilon_{t-1} + u_t, \qquad |\rho| < 1,$$

donde $\rho$ es la autocorrelación y los $u_t$ son errores independientes de media cero y varianza constante.

La autocorrelación de los errores se estima con la de los residuos $e_t$:

$$r_1 = \frac{\sum_{t=2}^{n} e_t e_{t-1}}{\sum_{t=1}^{n} e_t^2},$$

que usa que los residuos de un modelo con ordenada suman cero. Se diagnostica con la gráfica de residuos en orden temporal, con el gráfico de rezago ($e_t$ contra $e_{t-1}$) y con pruebas como la de Durbin-Watson.

## Cómo usar la visualización

Arriba están los residuos de una recta de tendencia, mes por mes, unidos por una línea. Abajo, el gráfico de rezago pone cada residuo contra el del mes anterior, con la recta de pendiente $r_1$. El panel da $r_1$, el estadístico de Durbin-Watson y el número de rachas de un mismo signo. Los controles fijan la autocorrelación verdadera de los errores y el número de meses. La reproducción, tras el botón de reinicio, agrega los meses de uno en uno.

Lleva la autocorrelación a 0.9 y observa las rachas largas y la nube del rezago estirada en diagonal. Ponla en -0.7 y mira el zigzag y la diagonal opuesta.

## Ejemplo

Una recta de tendencia de la producción mensual de una planta, en toneladas, deja estos residuos en seis meses consecutivos: $2, 3, 1, -1, -3, -2$.

1. Productos de residuos consecutivos: $2 \times 3 + 3 \times 1 + 1 \times (-1) + (-1)(-3) + (-3)(-2) = 6 + 3 - 1 + 3 + 6 = 17$.
2. Suma de cuadrados: $4 + 9 + 1 + 1 + 9 + 4 = 28$.
3. Autocorrelación de primer orden: $r_1 = 17/28 = 0.61$.
4. Los signos forman solo dos rachas: tres meses arriba y tres abajo. Con residuos independientes, lo esperado serían alrededor de 3.5 rachas en seis meses.
5. Con seis datos la evidencia es débil, pero el patrón es el típico de autocorrelación positiva.

:::figura[Sin autocorrelación: con ρ = 0, los signos cambian sin patrón, r₁ = -0.11 y hay 35 rachas en 60 meses, cerca de las 30.5 esperadas con residuos independientes.]{componente="RegressionPlayground"}
```yaml
modo: autocorrelacion
nombres:
  x: mes
  y: residuo (toneladas)
valores:
  rho: 0
  n: 60
```
:::

## Propiedades

- **Insesgadez conservada:** con predictores exógenos, mínimos cuadrados sigue siendo insesgado.
- **Errores estándar incorrectos:** con $\rho > 0$ y predictores con tendencia, los errores estándar usuales subestiman la variabilidad; los intervalos son demasiado angostos y las pruebas rechazan de más.
- **Pérdida de eficiencia:** mínimos cuadrados generalizados, que modela la correlación, da estimadores con menor varianza.
- **Causas típicas:** inercia de los procesos, variables omitidas que cambian lentamente, forma funcional equivocada en una tendencia.
- **Remedios:** modelar la correlación de los errores, agregar rezagos o variables omitidas, o usar errores estándar robustos a autocorrelación (Newey-West).

:::figura[Autocorrelación negativa: con ρ = -0.7, los residuos alternan de signo, r₁ = -0.66 y hay 41 rachas en 60 meses.]{componente="RegressionPlayground"}
```yaml
modo: autocorrelacion
nombres:
  x: mes
  y: residuo (toneladas)
valores:
  rho: -0.7
  n: 60
```
:::

## Errores comunes

- **Buscarla en datos sin orden.** En una muestra transversal sin orden natural, la autocorrelación del orden en que se capturaron los datos no tiene significado.
- **Confundir autocorrelación de los residuos con correlación entre predictores.** Una es entre errores de observaciones distintas; la otra, entre columnas de la matriz de diseño.
- **Creer que sesga la pendiente.** El problema es la inferencia, salvo que el modelo incluya la respuesta rezagada como predictor.
- **Ignorar que puede venir de una forma funcional equivocada.** Una tendencia curva ajustada con recta deja rachas aunque los errores verdaderos sean independientes.

:::figura[Autocorrelación fuerte: con ρ = 0.9, los residuos dan largas vueltas alrededor de cero, r₁ = 0.78 y solo hay 13 rachas en 60 meses.]{componente="RegressionPlayground"}
```yaml
modo: autocorrelacion
nombres:
  x: mes
  y: residuo (toneladas)
valores:
  rho: 0.9
  n: 60
```
:::

## Conexiones

La autocorrelación viola la independencia de los errores, uno de los [[supuestos-del-modelo-lineal]], y se mide como una [[correlacion-de-pearson]] entre residuos consecutivos. La [[prueba-de-durbin-watson]] la contrasta formalmente. Igual que la [[heterocedasticidad]], deja los coeficientes insesgados pero invalida los errores estándar clásicos.

## Formulario

:::formula[Errores autorregresivos de orden 1]
$$
\varepsilon_t = \rho\,\varepsilon_{t-1} + u_t
$$

- $\varepsilon_t$: error del periodo $t$.
- $\rho$: autocorrelación de primer orden, con $|\rho| < 1$.
- $u_t$: error independiente de media cero y varianza constante.
:::

:::formula[Autocorrelación de los residuos]
$$
r_1 = \frac{\sum_{t=2}^{n} e_t e_{t-1}}{\sum_{t=1}^{n} e_t^2}
$$

- $e_t$: residuo del periodo $t$.
- $n$: número de periodos.
- $r_1$: estimación de $\rho$.
:::
