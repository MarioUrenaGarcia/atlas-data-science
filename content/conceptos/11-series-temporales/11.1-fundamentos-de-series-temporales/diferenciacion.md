---
id: diferenciacion
titulo: Diferenciación
titulo_en: Differencing
alias:
  - primeras diferencias
  - diferencias de orden d
  - operador diferencia
modulo: 11
submodulo: '11.1'
orden: 9
nivel: basico
prerrequisitos:
  - estacionariedad-en-series-temporales
etiquetas:
  - transformaciones
  - tendencia
  - estacionariedad
  - integración
resumen: >
  Diferenciar una serie es reemplazar cada valor por su cambio respecto al periodo anterior. Elimina tendencias y raíces
  unitarias, y aplicada d veces convierte una serie integrada de orden d en una estacionaria.
formula: '\nabla y_t = y_t - y_{t-1} = (1 - B)\,y_t,\qquad \nabla^d y_t = (1 - B)^d y_t'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: diferenciacion
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: false
---

## Intuición

El precio de una acción sube y baja sin volver a un nivel fijo, así que no es estacionario. Pero el cambio de un día a otro, cuánto subió o bajó, sí suele fluctuar alrededor de cero con una dispersión parecida. Pasar de los niveles a los cambios es **diferenciar**.

La diferenciación elimina lo que se acumula. Si una serie crece en línea recta, sus diferencias son constantes; si crece como una parábola, hay que diferenciar dos veces para llegar a una constante. Una caminata aleatoria, que es la suma acumulada de ruido, se vuelve ruido blanco al diferenciarla una vez. Por eso se dice que una serie es integrada de orden $d$ cuando necesita $d$ diferencias para volverse estacionaria. El costo es que se pierde un dato por cada diferencia y que diferenciar de más introduce una correlación negativa artificial.

## Definición

:::definicion[Diferenciación]
La **primera diferencia** de una serie es

$$
\nabla y_t = y_t - y_{t-1} = (1 - B)\,y_t,
$$

donde $B$ es el operador de rezago, $B y_t = y_{t-1}$. La **diferencia de orden $d$** es $\nabla^d y_t = (1 - B)^d y_t$; por ejemplo, $\nabla^2 y_t = y_t - 2y_{t-1} + y_{t-2}$. Una serie es **integrada de orden $d$**, $I(d)$, si $\nabla^d y_t$ es estacionaria y $\nabla^{d-1} y_t$ no lo es.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: valor de la serie en el momento $t$.
- $\nabla$: operador diferencia; $\nabla^d$: aplicado $d$ veces.
- $B$: operador de rezago, que desplaza la serie un periodo hacia atrás.
- $d$: orden de diferenciación; $I(d)$: integrada de orden $d$.
:::

## Cómo usar la visualización

La serie original aparece arriba con su correlograma y, al reproducir, se agregan debajo sus diferencias, cada una con el suyo. El control elige el orden de diferenciación de 0 a 2 y el selector cambia entre una caminata aleatoria, una tendencia lineal con ruido y ruido blanco, todas de 200 datos. Las lecturas dan la desviación estándar de cada versión y su autocorrelación en el rezago 1.

Experimentos sugeridos: diferenciar la caminata una vez y ver que el correlograma queda dentro de la banda; diferenciarla dos veces y observar la autocorrelación cercana a $-0.5$ en el rezago 1, señal de sobrediferenciación; diferenciar el ruido blanco y comprobar que su desviación crece cerca de $\sqrt{2}$ veces.

## Ejemplo

Las ventas trimestrales de una cooperativa, en millones de pesos, son $(10, 13, 16, 19, 22)$.

1. Primeras diferencias: $13 - 10 = 3$, $16 - 13 = 3$, $19 - 16 = 3$, $22 - 19 = 3$. La tendencia lineal desaparece y queda una constante.
2. Segundas diferencias: $0, 0, 0$.
3. Reconstrucción: con el primer valor 10 y las diferencias, $10 + 3 = 13$, $13 + 3 = 16$, y así hasta 22.

:::figura[Las ventas de la cooperativa y sus dos diferencias: la primera es constante en 3 y la segunda vale 0 en todos los periodos.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion
datos: [10, 13, 16, 19, 22]
orden: 2
```
:::

## Propiedades

- **Elimina tendencias polinomiales.** $d$ diferencias reducen un polinomio de grado $d$ a una constante.
- **Caminata aleatoria.** Si $y_t = y_{t-1} + \varepsilon_t$, entonces $\nabla y_t = \varepsilon_t$.
- **Sobrediferenciación.** Si $\varepsilon_t$ es ruido blanco, $\nabla \varepsilon_t$ tiene autocorrelación $-0.5$ en el rezago 1 y varianza duplicada.
- **Es invertible con un valor inicial.** Sumar las diferencias desde $y_1$ reconstruye la serie.

:::figura[Una caminata aleatoria y su primera diferencia: la serie vaga sin nivel fijo y su correlograma decae despacio; la diferencia es ruido blanco con el correlograma dentro de la banda.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion
serie: caminata
orden: 1
```
:::

## Errores comunes

- **Diferenciar por costumbre.** Una serie ya estacionaria diferenciada gana una correlación negativa artificial y más varianza.

:::figura[Ruido blanco diferenciado: la autocorrelación en el rezago 1 baja a cerca de -0.5 y la desviación sube cerca de 1.4 veces.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion
serie: ruido
orden: 1
```
:::

:::figura[Una caminata diferenciada dos veces: la segunda diferencia muestra la autocorrelación cercana a -0.5 de la sobrediferenciación.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion
serie: caminata
orden: 2
```
:::
- **Olvidar deshacer la diferenciación al pronosticar.** El pronóstico de las diferencias se acumula sobre el último nivel observado.
- **Diferenciar una serie con tendencia determinista suave.** Si la tendencia es una recta exacta más ruido estacionario, restar la recta es más eficiente que diferenciar.

:::figura[Tendencia lineal más ruido diferenciada: la tendencia desaparece, pero la diferencia queda con autocorrelación cercana a -0.5, como en la sobrediferenciación.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion
serie: tendencia
orden: 1
```
:::

## Conexiones

Usa el [[rezagos-y-operador-de-rezago|operador de rezago]] y busca la [[estacionariedad-en-series-temporales]]. Convierte la [[caminata-aleatoria-como-serie-temporal]] en [[ruido-blanco]], se complementa con la [[diferenciacion-estacional]] y su orden es la $d$ del modelo ARIMA. Las [[prueba-de-dickey-fuller-aumentada|pruebas de raíz unitaria]] ayudan a decidir cuántas veces diferenciar.

## Formulario

:::formula[Primera diferencia]
$$
\nabla y_t = y_t - y_{t-1} = (1 - B)\,y_t
$$

- $y_t$: serie; $B$: operador de rezago, $B y_t = y_{t-1}$.
:::

:::formula[Segunda diferencia]
$$
\nabla^2 y_t = y_t - 2y_{t-1} + y_{t-2}
$$

- $y_t$, $y_{t-1}$, $y_{t-2}$: valores de la serie en tres periodos consecutivos.
:::

:::formula[Efecto de diferenciar ruido blanco]
$$
\operatorname{Var}(\nabla \varepsilon_t) = 2\sigma^2, \qquad \rho_{\nabla \varepsilon}(1) = -\tfrac{1}{2}
$$

- $\varepsilon_t$: ruido blanco con varianza $\sigma^2$; $\rho_{\nabla \varepsilon}(1)$: autocorrelación de sus diferencias en el rezago 1.
:::
