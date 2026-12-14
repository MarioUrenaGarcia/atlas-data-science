---
id: modelos-de-funcion-de-transferencia
titulo: Modelos de función de transferencia
titulo_en: Transfer function models
alias:
  - rezagos distribuidos
  - modelo de Box-Jenkins con entrada
  - respuesta dinámica
modulo: 11
submodulo: '11.3'
orden: 15
nivel: avanzado
prerrequisitos:
  - arimax-y-variables-exogenas
etiquetas:
  - efectos dinámicos
  - rezagos distribuidos
  - entrada y salida
  - ARIMA
resumen: >
  Un modelo de función de transferencia describe cómo una variable de entrada afecta a la serie a lo largo de varios periodos,
  con un cociente de polinomios en el rezago, más un error ARIMA.
formula: 'y_t = \frac{\omega(B)}{\delta(B)}\,B^b\,x_t + \frac{\theta(B)}{\phi(B)}\,\varepsilon_t'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: transferencia
    omega: 3
    delta: 0.7
    retardo: 2
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Una campaña de publicidad no sube las ventas solo la semana en que sale al aire. El efecto tarda en llegar, alcanza un máximo y se desvanece a lo largo de varias semanas. Un modelo que solo incluye la publicidad de la semana actual no ve ese perfil. Un **modelo de función de transferencia** describe cómo la entrada se transforma en la salida con el paso del tiempo: un retardo antes de que empiece el efecto, una respuesta inmediata y una cola que decae.

El perfil se escribe con un cociente de polinomios en el operador de rezago. El numerador da los primeros efectos y el denominador hace que se prolonguen con decaimiento geométrico, de modo que con pocos parámetros se describen respuestas largas. Encima de eso, el ruido que queda se modela con un ARIMA. El conjunto de pesos que relacionan un impulso de la entrada con la salida se llama **función de respuesta al impulso**.

## Definición

:::definicion[Modelo de función de transferencia]
La salida $y_t$ depende de la entrada $x_t$ según

$$
y_t = \frac{\omega(B)}{\delta(B)}\,B^b\,x_t + n_t, \qquad \phi(B)\,n_t = \theta(B)\,\varepsilon_t,
$$

con $\omega(B) = \omega_0 - \omega_1 B - \cdots - \omega_s B^s$, $\delta(B) = 1 - \delta_1 B - \cdots - \delta_r B^r$ y retardo $b$. Los pesos de respuesta al impulso $v_j$ cumplen $\sum_j v_j B^j = \omega(B) B^b / \delta(B)$, y la ganancia de largo plazo es $\sum_j v_j = \omega(1)/\delta(1)$.
:::

:::nota[Qué significa cada símbolo]
- $x_t$: entrada; $y_t$: salida; $n_t$: ruido con estructura ARMA.
- $\omega(B)$: polinomio del numerador; $\delta(B)$: del denominador.
- $b$: retardo en periodos antes de que la entrada afecte a la salida.
- $v_j$: efecto sobre $y_{t+j}$ de un impulso unitario en $x_t$.
- $\phi(B)$, $\theta(B)$: polinomios AR y MA del ruido.
:::

## Cómo usar la visualización

Las barras de la parte baja de la gráfica marcan tres campañas de publicidad de un millón; la línea gruesa es su efecto sobre las ventas y la delgada, las ventas con ruido. Los controles fijan $\omega_0$, $\delta_1$ y el retardo $b$. Al reproducir, un punto sigue la primera campaña semana por semana, el encabezado calcula el peso $v_j$ de esa semana y el panel inferior agrega las barras de los pesos. Las lecturas dan el efecto acumulado y la ganancia de largo plazo.

Experimentos sugeridos: con $\delta_1 = 0$, ver un efecto de una sola semana; subir $\delta_1$ a 0.8 y observar la cola larga que encima las campañas; cambiar $b$ y ver cómo se desplaza el inicio del efecto.

## Ejemplo

Con $b = 1$, $\omega_0 = 4$ y $\delta_1 = 0.5$: $y_t = \frac{4}{1 - 0.5B}\,x_{t-1} + n_t$.

1. Pesos: $v_0 = 0$, $v_1 = 4$, $v_2 = 2$, $v_3 = 1$, $v_4 = 0.5$, ...
2. Un gasto de 1 millón en la semana 0 sube las ventas 4 en la semana 1, 2 en la 2, 1 en la 3.
3. Ganancia total: $4/(1 - 0.5) = 8$ unidades por cada millón.

:::figura[Los pesos del ejemplo con b = 1, ω₀ = 4 y δ₁ = 0.5: 0, 4, 2, 1 y 0.5, que suman una ganancia de 8 unidades por millón.]{componente="ForecastViz"}
```yaml
modo: transferencia
omega: 4
delta: 0.5
retardo: 1
```
:::

## Propiedades

- **Parsimonia.** Un denominador de primer grado describe una respuesta infinita con un solo parámetro.
- **Identificación.** Se usa la correlación cruzada entre la entrada preblanqueada y la salida filtrada para proponer $b$, $r$ y $s$.
- **Retroalimentación.** El modelo supone que la salida no afecta a la entrada; si lo hace, se necesita un VAR.

## Errores comunes

- **Leer la correlación cruzada sin preblanquear.** La autocorrelación de cada serie produce correlaciones cruzadas espurias.
- **Usarlo cuando hay retroalimentación.** Si las ventas también deciden el gasto en publicidad, las estimaciones se sesgan.
- **Confundir el efecto inmediato con la ganancia total.** La ganancia suma todos los pesos.

:::figura[Con δ₁ = 0 todo el efecto ocurre en la semana siguiente a la campaña: el peso ω₀ = 4 coincide con la ganancia total, cosa que deja de pasar en cuanto δ₁ es positivo.]{componente="ForecastViz"}
```yaml
modo: transferencia
omega: 4
delta: 0
retardo: 1
```
:::

## Conexiones

Extiende la [[regresion-con-errores-arima]] con efectos distribuidos escritos con el [[rezagos-y-operador-de-rezago|operador de rezago]]. Se identifica con la [[correlacion-cruzada]] y, cuando hay influencias en ambos sentidos, se reemplaza por los [[vectores-autorregresivos-var]].

## Formulario

:::formula[Función de transferencia]
$$
y_t = \frac{\omega(B)}{\delta(B)}\,B^b\,x_t + n_t
$$

- $\omega$, $\delta$: polinomios; $b$: retardo; $n_t$: ruido ARMA.
:::

:::formula[Ganancia de largo plazo]
$$
g = \sum_{j \ge 0} v_j = \frac{\omega(1)}{\delta(1)}
$$

- $v_j$: pesos de respuesta al impulso.
:::
