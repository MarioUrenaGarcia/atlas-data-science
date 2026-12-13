---
id: arimax-y-variables-exogenas
titulo: ARIMAX y variables exógenas
titulo_en: ARIMAX and exogenous variables
alias:
  - ARIMAX
  - ARMAX
  - regresores externos
modulo: 11
submodulo: '11.3'
orden: 14
nivel: intermedio
prerrequisitos:
  - modelo-arima
  - recta-de-regresion
etiquetas:
  - regresores
  - variables exógenas
  - pronóstico
  - ARIMA
resumen: >
  Un ARIMAX agrega a un modelo ARIMA variables externas que influyen en la serie, como precios, clima o promociones. Para
  pronosticar se necesitan los valores futuros de esas variables.
formula: '\phi(B)\,y_t = c + \beta\,x_t + \theta(B)\,\varepsilon_t'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: arimax
    futuraConocida: false
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Las ventas de una heladería dependen de su propia inercia, pero también de la temperatura. Un ARIMA solo mira el pasado de las ventas y no puede anticipar que la próxima semana viene una ola de calor. Si el pronóstico del clima está disponible, conviene usarlo. Un **ARIMAX** incluye esa variable externa, o exógena, en la ecuación: las ventas dependen de sus rezagos, de los choques pasados y de la temperatura del día.

La parte práctica es clave: para pronosticar las ventas de mañana con el modelo, hace falta la temperatura de mañana. Si se conoce (un día feriado, una promoción planeada, un precio fijado) el modelo mejora mucho; si hay que pronosticarla, su incertidumbre se suma a la del pronóstico. Hay además una sutileza: en la forma ARMAX clásica, el coeficiente de la variable externa no se interpreta como un efecto directo, porque se mezcla con la dinámica autorregresiva. Por eso muchas veces se prefiere la regresión con errores ARIMA.

## Definición

:::definicion[Modelo ARMAX]
Con una variable exógena $x_t$, el **ARMAX$(p, q)$** es

$$
\phi(B)\,y_t = c + \beta\,x_t + \theta(B)\,\varepsilon_t,
$$

y el ARIMAX aplica el mismo modelo a la serie diferenciada. El efecto de un cambio permanente de una unidad en $x$ sobre el nivel de largo plazo de $y$ es $\beta/\phi(1) = \beta/(1 - \phi_1 - \cdots - \phi_p)$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: serie de interés; $x_t$: variable exógena.
- $\beta$: coeficiente de la variable exógena.
- $\phi(B)$, $\theta(B)$: polinomios AR y MA; $c$: constante; $\varepsilon_t$: ruido blanco.
- $\phi(1)$: polinomio AR evaluado en 1.
:::

## Cómo usar la visualización

Se simulan 90 días de ventas que dependen de las del día anterior y de la temperatura; en los 10 días siguientes llega una ola de calor. Al reproducir, las dos series aparecen por tramos y en el último paso se dibuja el pronóstico de 10 días contra las ventas reales. Un interruptor incluye o quita la temperatura del modelo, y otro decide si la temperatura futura se conoce o se reemplaza por su promedio. Las lecturas dan los coeficientes estimados, el efecto de largo plazo de un grado y el error del pronóstico.

Experimentos sugeridos: encender la temperatura futura conocida y ver cómo el pronóstico sigue la ola de calor; quitar la temperatura del modelo y comparar el error; cambiar la semilla y ver cuánto varían las estimaciones alrededor de 0.5 y 3.

## Ejemplo

ARMAX(1,0): $y_t = 20 + 0.5\,y_{t-1} + 3\,x_t + \varepsilon_t$, con $y$ las ventas en miles de pesos y $x$ la temperatura en grados.

1. Si ayer se vendieron 100 y mañana se esperan 30 grados: $\hat{y} = 20 + 50 + 90 = 160$.
2. Con 25 grados: $\hat{y} = 20 + 50 + 75 = 145$.
3. Efecto de largo plazo de un grado más, sostenido: $3/(1 - 0.5) = 6$ mil pesos, el doble del efecto inmediato.

:::figura[Ventas simuladas con el modelo del ejemplo: se estiman φ = 0.54 y β = 2.69 por grado, con efecto de largo plazo 5.84, cerca de los valores verdaderos 0.5, 3 y 6.]{componente="ForecastViz"}
```yaml
modo: arimax
```
:::

## Propiedades

- **Mejora con regresores conocidos.** Calendario, promociones y precios planeados aportan sin agregar incertidumbre.
- **Efectos dinámicos.** En el ARMAX, el efecto de $x$ se propaga con la dinámica del AR.
- **Regresores rezagados.** Se pueden incluir $x_{t-1}, x_{t-2}, \dots$ cuando el efecto tarda en llegar.

## Errores comunes

- **Usar valores futuros reales de $x$ al evaluar.** En producción no estarán disponibles; la evaluación resulta optimista, una forma de fuga.
- **Interpretar $\beta$ como el efecto total.** En el ARMAX el efecto total incluye la propagación por los rezagos.
- **Incluir regresores con raíz unitaria sin cuidado.** Puede producir regresiones espurias.

:::figura[Sin la temperatura, el modelo solo extrapola las ventas pasadas y no anticipa la ola de calor: su error de pronóstico es 13.37, contra 4.25 del modelo con temperatura.]{componente="ForecastViz"}
```yaml
modo: arimax
incluir: false
```
:::

## Conexiones

Extiende el [[modelo-arima]] con la idea de la [[recta-de-regresion|regresión lineal simple]]. La [[regresion-con-errores-arima]] es la alternativa con coeficientes interpretables, y los [[modelos-de-funcion-de-transferencia]] permiten efectos distribuidos en el tiempo.

## Formulario

:::formula[Modelo ARMAX]
$$
\phi(B)\,y_t = c + \beta\,x_t + \theta(B)\,\varepsilon_t
$$

- $x_t$: variable exógena; $\beta$: su coeficiente.
:::

:::formula[Efecto de largo plazo]
$$
\frac{\beta}{1 - \phi_1 - \cdots - \phi_p}
$$

- Cambio en el nivel de $y$ por un aumento sostenido de una unidad en $x$.
:::
