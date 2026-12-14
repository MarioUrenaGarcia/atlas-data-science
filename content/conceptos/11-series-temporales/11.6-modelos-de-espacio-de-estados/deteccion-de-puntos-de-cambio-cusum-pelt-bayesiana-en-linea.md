---
id: deteccion-de-puntos-de-cambio-cusum-pelt-bayesiana-en-linea
titulo: Detección de puntos de cambio (CUSUM, PELT, bayesiana en línea)
titulo_en: Change point detection
alias:
  - CUSUM
  - PELT
  - BOCPD
  - detección de cambios estructurales
modulo: 11
submodulo: '11.6'
orden: 11
nivel: avanzado
prerrequisitos:
  - estacionariedad-en-series-temporales
  - prueba-de-razon-de-verosimilitud
etiquetas:
  - cambios estructurales
  - segmentación
  - monitoreo
  - detección en línea
resumen: >
  Busca los momentos en que cambia la distribución de una serie: CUSUM vigila sumas acumuladas, PELT segmenta la serie
  con un costo penalizado y el método bayesiano en línea sigue la edad del régimen actual.
formula: 'S_t = \max(0,\ S_{t-1} + x_t - \mu_0 - k),\qquad \text{alarma si } S_t > h'
visualizacion:
  componente: KalmanFilterViz
  parametros:
    modo: puntos-de-cambio
referencias:
  - clave: montgomery-doe
  - clave: murphy
publicado: true
---

## Intuición

Una línea de producción llena botellas de 500 ml. Un día, una válvula se desgasta y empieza a llenar 503 ml en promedio. Cada botella varía unos mililitros de todos modos, así que una sola medición no delata el cambio; pero la suma de las desviaciones respecto a 500 empieza a crecer de forma sostenida. **CUSUM** vigila esa suma acumulada y da la alarma cuando supera un umbral, detectando corrimientos pequeños mucho antes que una regla basada en valores individuales.

Otras veces la serie completa ya está disponible y se quiere dividirla en tramos homogéneos: cuántos cambios hubo y dónde. **PELT** encuentra la segmentación que minimiza la suma de los costos de ajuste de cada tramo más una penalización por cada cambio, y lo hace en tiempo casi lineal descartando candidatos que ya no pueden ser óptimos. El enfoque **bayesiano en línea** lleva una distribución de probabilidad sobre la "edad" del régimen actual, cuántos datos lleva desde el último cambio, y la actualiza con cada observación.

## Definición

:::definicion[Tres métodos]
**CUSUM** para un aumento de la media desde $\mu_0$:
$$
S_0 = 0, \qquad S_t = \max(0,\ S_{t-1} + x_t - \mu_0 - k),
$$
con alarma cuando $S_t > h$.

**PELT** minimiza sobre los puntos de cambio $\tau_1 < \cdots < \tau_m$:
$$
\sum_{i=0}^{m} \mathcal{C}(x_{\tau_i + 1 : \tau_{i+1}}) + \beta m,
$$
con $\mathcal{C}$ un costo de segmento, por ejemplo menos dos veces la logverosimilitud, y $\beta$ la penalización por cambio.

**Detección bayesiana en línea** actualiza la distribución de la edad del régimen $r_t$:
$$
P(r_t, x_{1:t}) = \sum_{r_{t-1}} P(r_t \mid r_{t-1})\,P(x_t \mid r_{t-1}, x^{(r)})\,P(r_{t-1}, x_{1:t-1}),
$$
donde $P(r_t \mid r_{t-1})$ vale $H$ si $r_t = 0$ (cambio) y $1 - H$ si $r_t = r_{t-1} + 1$.
:::

:::nota[Qué significa cada símbolo]
- $x_t$: observación; $\mu_0$: media bajo control; $k$: holgura, por lo común la mitad del corrimiento a detectar; $h$: umbral de alarma.
- $\tau_i$: puntos de cambio; $m$: número de cambios; $\mathcal{C}$: costo de un segmento; $\beta$: penalización.
- $r_t$: edad del régimen actual; $H$: probabilidad de cambio por paso; $x^{(r)}$: datos del régimen actual.
:::

## Cómo usar la visualización

Se simula una serie de 200 datos cuya media sube $\delta$ en $t = 81$ y regresa en $t = 141$. El selector elige el método: CUSUM dibuja la suma acumulada y el umbral $h$ y marca la alarma; PELT, al terminar, dibuja las medias de los segmentos que encuentra con penalización $\beta$; el método bayesiano en línea dibuja la longitud de racha más probable, que cae a cero tras un cambio. Al reproducir, los datos llegan por tramos.

Experimentos sugeridos: con un cambio pequeño, comparar cuánto tarda CUSUM en alarmar con $h = 4$ y con $h = 8$; bajar $\beta$ en PELT y ver aparecer cambios falsos; con el método bayesiano, ver cómo la racha se reinicia en cada cambio.

## Ejemplo

CUSUM con $\mu_0 = 500$, $k = 1.5$ y $h = 5$. Mediciones: 501, 499, 503, 504, 502, 504.

1. $S_1 = \max(0, 1 - 1.5) = 0$; $S_2 = 0$.
2. $S_3 = \max(0, 3 - 1.5) = 1.5$; $S_4 = 1.5 + 2.5 = 4.0$.
3. $S_5 = 4.0 + 0.5 = 4.5$; $S_6 = 4.5 + 2.5 = 7.0 > 5$: alarma en la sexta botella.

:::figura[Las botellas del ejemplo con referencia 500, holgura 1.5 y umbral 5: la suma acumulada vale 0, 0, 1.5, 4.0, 4.5 y 7.0, y alarma en la sexta botella.]{componente="KalmanFilterViz"}
```yaml
modo: puntos-de-cambio
datos: [501, 499, 503, 504, 502, 504]
referencia: 500
holgura: 1.5
h: 5
```
:::

## Propiedades

- **CUSUM** es óptimo para detectar un corrimiento conocido con el menor retraso para una tasa de falsas alarmas dada.
- **PELT** encuentra la segmentación óptima exacta con costo esperado lineal si los cambios crecen con la longitud.
- **El bayesiano en línea** da probabilidades, no solo alarmas.

:::figura[El método bayesiano en línea sobre la misma clase de serie: la longitud de racha más probable crece de uno en uno y vuelve a cero poco después de cada cambio.]{componente="KalmanFilterViz"}
```yaml
modo: puntos-de-cambio
metodo: bayes
cambio: 2
```
:::

## Errores comunes

- **Elegir $h$ o $\beta$ sin calibrar falsas alarmas.** Se debe fijar la longitud media de corrida bajo control.
- **Aplicar costos de media a cambios de varianza.** El costo debe corresponder al tipo de cambio.
- **Usar detección fuera de línea para decisiones en tiempo real.** PELT usa toda la serie.

## Conexiones

Detecta violaciones de la [[estacionariedad-en-series-temporales]] usando la [[prueba-de-razon-de-verosimilitud|razón de verosimilitudes]]; CUSUM aparece también en las gráficas de control, y los [[modelos-de-cambio-de-regimen-de-markov]] son la alternativa cuando los regímenes se repiten.

## Formulario

:::formula[CUSUM]
$$
S_t = \max(0,\ S_{t-1} + x_t - \mu_0 - k)
$$

- $\mu_0$: media de referencia; $k$: holgura; alarma si $S_t > h$.
:::

:::formula[Costo penalizado de PELT]
$$
\sum_{i=0}^{m} \mathcal{C}(x_{\tau_i + 1 : \tau_{i+1}}) + \beta m
$$

- $\mathcal{C}$: costo de segmento; $\beta$: penalización; $m$: cambios.
:::

:::formula[Duración esperada del régimen en el modelo bayesiano]
$$
\mathbb{E}[\text{duración}] = \frac{1}{H}
$$

- $H$: probabilidad de cambio por paso.
:::
