---
id: heterocedasticidad-condicional
titulo: Heterocedasticidad condicional
titulo_en: Conditional heteroskedasticity
alias:
  - varianza condicional
  - volatilidad condicional
  - prueba ARCH de Engle
modulo: 11
submodulo: '11.5'
orden: 3
nivel: avanzado
prerrequisitos:
  - hechos-estilizados-de-series-financieras
  - esperanza-condicional
etiquetas:
  - volatilidad
  - varianza condicional
  - pruebas de hipótesis
  - finanzas
resumen: >
  Una serie tiene heterocedasticidad condicional cuando su varianza, dado el pasado, cambia con el tiempo aunque su varianza
  incondicional sea constante. Se detecta con la autocorrelación de los residuos al cuadrado.
formula: 'r_t = \mu + a_t,\qquad a_t = \sigma_t z_t,\qquad \sigma_t^2 = \operatorname{Var}(r_t \mid \mathcal{F}_{t-1})'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: heterocedasticidad
    persistencia: 0.95
referencias:
  - clave: tsay
publicado: true
---

## Intuición

Antes de un anuncio del banco central, los operadores saben que el tipo de cambio puede moverse mucho; en una semana tranquila de verano, saben que se moverá poco. La varianza de mañana, dado lo que se sabe hoy, cambia con las circunstancias. Eso es **heterocedasticidad condicional**: la dispersión esperada depende de la información disponible.

La palabra "condicional" es clave. La serie puede ser estacionaria, con una varianza de largo plazo fija; lo que cambia es la varianza que se espera para el próximo periodo, dada la historia reciente. Después de una racha de movimientos grandes, la varianza condicional es alta; tras semanas tranquilas, baja. Los modelos ARCH y GARCH describen exactamente cómo se actualiza esa varianza con cada dato nuevo.

## Definición

:::definicion[Heterocedasticidad condicional]
Se escribe el rendimiento como $r_t = \mu_t + a_t$, con $\mu_t = \mathbb{E}[r_t \mid \mathcal{F}_{t-1}]$ y la innovación

$$
a_t = \sigma_t z_t, \qquad z_t \text{ i.i.d. con media 0 y varianza 1},
$$

donde $\sigma_t^2 = \operatorname{Var}(r_t \mid \mathcal{F}_{t-1})$ es la **varianza condicional**. Hay heterocedasticidad condicional si $\sigma_t^2$ no es constante. La **prueba ARCH de Engle** regresa $\hat{a}_t^2$ sobre $\hat{a}_{t-1}^2, \dots, \hat{a}_{t-m}^2$; bajo la nula de varianza constante, $nR^2 \sim \chi^2_m$ aproximadamente.
:::

:::nota[Qué significa cada símbolo]
- $r_t$: rendimiento; $\mu_t$: media condicional; $a_t$: innovación.
- $\mathcal{F}_{t-1}$: información disponible hasta $t - 1$.
- $\sigma_t^2$: varianza condicional; $\sigma_t$: volatilidad.
- $z_t$: innovación estandarizada.
- $m$: rezagos de la prueba; $n$: observaciones; $R^2$: coeficiente de determinación de la regresión auxiliar.
:::

## Cómo usar la visualización

Se simulan 500 datos de una serie con varianza condicional GARCH, con $\alpha = 0.1$ y la persistencia $\alpha + \beta$ del control; un interruptor la apaga y deja varianza constante. Al reproducir, la serie aparece por tramos con la banda $\pm 2\sigma_t$, que se ensancha y estrecha. En el último paso aparecen la ACF de $a_t$ y la de $a_t^2$ y la prueba ARCH de Engle con cinco rezagos, cuyo estadístico $nR^2$ construye el encabezado.

Experimentos sugeridos: con persistencia alta, ver rachas largas de volatilidad y la ACF de $a_t^2$ con barras fuera de la banda mientras la de $a_t$ no; apagar la volatilidad y comprobar que la prueba deja de rechazar; bajar la persistencia a 0.5 y ver rachas más cortas.

## Ejemplo

Con $n = 500$ residuos de un modelo para la media, la regresión de $\hat{a}_t^2$ sobre cinco rezagos usa 495 observaciones y da $R^2 = 0.0443$.

1. Estadístico: $nR^2 = 495 \times 0.0443 = 21.9$.
2. Valor crítico de $\chi^2_5$ al 5 %: 11.07.
3. Como $21.9 > 11.07$, se rechaza la varianza condicional constante; el valor p es 0.0005.

:::figura[La serie del ejemplo: la regresión de los cuadrados sobre cinco rezagos da R² = 0.0443 con 495 observaciones, nR² = 21.94 y valor p 0.0005.]{componente="TimeSeriesDecomposer"}
```yaml
modo: heterocedasticidad
persistencia: 0.95
semilla: 1
```
:::

## Propiedades

- **Compatible con ruido blanco.** $a_t$ puede no estar autocorrelacionado y aun así tener heterocedasticidad condicional.
- **Colas pesadas.** Mezclar normales de varianzas distintas produce una distribución incondicional con curtosis mayor que 3.
- **Pronóstico de varianza.** Permite intervalos de pronóstico que se adaptan al nivel de riesgo actual.

## Errores comunes

- **Confundirla con heterocedasticidad incondicional.** No se trata de una varianza que crece con el nivel de la serie.
- **Aplicar la prueba a los datos sin modelar la media.** La autocorrelación en la media contamina la prueba.
- **Tomar la volatilidad como observable.** $\sigma_t$ se estima; solo se observan los rendimientos.

:::figura[Con varianza constante la banda es fija y la prueba ARCH da nR² = 8.98 con valor p 0.110: no se rechaza.]{componente="TimeSeriesDecomposer"}
```yaml
modo: heterocedasticidad
activa: false
semilla: 1
```
:::

## Conexiones

Formaliza el agrupamiento de los [[hechos-estilizados-de-series-financieras]] con la varianza condicional, que se define como la [[esperanza-condicional]] del cuadrado de la desviación. Se modela con el [[modelo-arch]], el [[modelo-garch]] y la [[volatilidad-estocastica]], y se diagnostica en el [[diagnostico-de-residuos-en-series-temporales]].

## Formulario

:::formula[Descomposición de la innovación]
$$
a_t = \sigma_t z_t, \qquad \sigma_t^2 = \operatorname{Var}(r_t \mid \mathcal{F}_{t-1})
$$

- $z_t$: innovación estandarizada; $\sigma_t$: volatilidad condicional.
:::

:::formula[Prueba ARCH de Engle]
$$
nR^2 \sim \chi^2_m
$$

- $R^2$: de la regresión de $\hat{a}_t^2$ sobre $m$ rezagos; $n$: observaciones.
:::
